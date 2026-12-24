import { withTransaction, newUuid } from "../../utils";
import { createInitialBranches } from "./index";
import { setSetting } from "../../query/settings";
import { enqueueSync } from "../../../cloudSync/syncEvent";

export async function migrateToMainBranch(db, company, user_id) {
  return withTransaction(db, async () => {
    const MIGRATION_VERSION = 14;
    const now = new Date().toISOString();

    if (!company || !user_id) {
      throw new Error("Company and user_id are required");
    }

    // 1. Find or create Main Branch
    const mainBranch = await db.getFirstAsync(
      `
      SELECT id
      FROM branches
      WHERE company = ?
        AND is_main = 1
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [company]
    );

    let branchId;

    if (mainBranch) {
      branchId = mainBranch.id;
    } else {
      const createdBranch = await createInitialBranches(db, company);
      branchId = createdBranch.id;
    }

    // 2. Find owner's company membership
    const companyMember = await db.getFirstAsync(
      `
      SELECT uuid
      FROM company_members
      WHERE company = ?
        AND user_id = ?
        AND role = 'owner'
      LIMIT 1
      `,
      [company, user_id]
    );

    if (!companyMember) {
      throw new Error("Owner company membership not found");
    }

    // 3. Assign owner to Main Branch
    const existingMembership = await db.getFirstAsync(
      `
      SELECT id
      FROM branch_members
      WHERE branch = ?
        AND company_member = ?
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [branchId, companyMember.uuid]
    );

    let membershipId;

    if (existingMembership) {
      membershipId = existingMembership.id;

      await db.runAsync(
        `
        UPDATE branch_members
        SET is_default = 1,
            is_active = 1,
            updated_at = ?
        WHERE id = ?
        `,
        [now, membershipId]
      );
    } else {
      membershipId = newUuid();

      await db.runAsync(
        `
        INSERT INTO branch_members (
          id,
          branch,
          company_member,
          is_default,
          is_active
        )
        VALUES (?, ?, ?, 1, 1)
        `,
        [membershipId, branchId, companyMember.uuid]
      );
    }

    await enqueueSync(
      db,
      {
        model: "branch_members",
        record_id: membershipId,
        operation: "upsert",
      },
      company
    );

    // 4. Migrate existing branchless company records
    const tables = await db.getAllAsync(
      `
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
        AND name NOT LIKE 'sqlite_%'
      `
    );

    const migratedTables = [];

    for (const table of tables) {
      const tableName = table.name;
      const escapedTableName = tableName.replace(/"/g, '""');

      const columns = await db.getAllAsync(
        `PRAGMA table_info("${escapedTableName}")`
      );

      const hasCompany = columns.some(
        column => column.name === "company"
      );

      const hasBranch = columns.some(
        column => column.name === "branch"
      );

      const hasId = columns.some(
        column => column.name === "id"
      );

      if (!hasCompany || !hasBranch || !hasId) {
        continue;
      }

      // Get records before updating so their IDs can be queued
      const records = await db.getAllAsync(
        `
        SELECT id
        FROM "${escapedTableName}"
        WHERE company = ?
          AND branch IS NULL
        `,
        [company]
      );

      if (records.length === 0) {
        continue;
      }

      await db.runAsync(
        `
        UPDATE "${escapedTableName}"
        SET branch = ?
        WHERE company = ?
          AND branch IS NULL
        `,
        [branchId, company]
      );

      // Queue each migrated record for synchronization
      for (const record of records) {
        await enqueueSync(
          db,
          {
            model: tableName,
            record_id: record.id,
            operation: "upsert",
          },
          company
        );
      }

      migratedTables.push({
        table: tableName,
        records: records.length,
      });
    }

    // 5. Set Main Branch as current session branch
    await db.runAsync(
      `
      UPDATE app_session
      SET branch_uuid = ?
      WHERE company_uuid = ?
        AND user_uuid = ?
        AND (
          branch_uuid IS NULL
          OR branch_uuid = ''
        )
      `,
      [branchId, company, user_id]
    );

    // 6. Record migration version
    await setSetting(db, "db_version", MIGRATION_VERSION);

    return {
      success: true,
      branch_id: branchId,
      migrated_tables: migratedTables,
    };
  });
}