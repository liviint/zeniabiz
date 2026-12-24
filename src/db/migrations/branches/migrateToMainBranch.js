import { withTransaction, newUuid } from "../../utils";
import { setSetting } from "../../query/settings";

export async function migrateToMainBranch(db, company, user_id) {
  return withTransaction(db, async () => {
    const MIGRATION_VERSION = 14;
    const now = new Date().toISOString();

    if (!company || !user_id) {
      throw new Error("Company and user_id are required");
    }

    // 1. Find an existing Main Branch
    const mainBranch = await db.getFirstAsync(
      `
      SELECT uuid
      FROM branches
      WHERE company = ?
        AND is_main = 1
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [company]
    );

    let branchId;

    // 2. Create Main Branch if it doesn't exist
    if (mainBranch) {
      branchId = mainBranch.uuid;
    } else {
      branchId = newUuid();

      await db.runAsync(
        `
        INSERT INTO branches (
          uuid,
          company,
          name,
          code,
          phone,
          email,
          address,
          is_main,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, NULL, NULL, NULL, 1, 1, ?, ?)
        `,
        [
          branchId,
          company,
          "Main Branch",
          "MAIN",
          now,
          now,
        ]
      );
    }

    // 3. Find the owner's company membership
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

    // 4. Assign owner to Main Branch
    const existingMembership = await db.getFirstAsync(
      `
      SELECT uuid
      FROM branch_members
      WHERE branch = ?
        AND company_member = ?
      LIMIT 1
      `,
      [branchId, companyMember.uuid]
    );

    if (existingMembership) {
      await db.runAsync(
        `
        UPDATE branch_members
        SET is_default = 1,
            is_active = 1
        WHERE uuid = ?
        `,
        [existingMembership.uuid]
      );
    } else {
      await db.runAsync(
        `
        INSERT INTO branch_members (
          uuid,
          branch,
          company_member,
          is_default,
          is_active
        )
        VALUES (?, ?, ?, 1, 1)
        `,
        [
          newUuid(),
          branchId,
          companyMember.uuid,
        ]
      );
    }

    // 5. Migrate all existing branchless company records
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

      if (!hasCompany || !hasBranch) {
        continue;
      }

      const result = await db.runAsync(
        `
        UPDATE "${escapedTableName}"
        SET branch = ?
        WHERE company = ?
          AND branch IS NULL
        `,
        [branchId, company]
      );

      if (result.changes > 0) {
        migratedTables.push({
          table: tableName,
          records: result.changes,
        });
      }
    }

    // 6. Set Main Branch as the current session branch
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
      [
        branchId,
        company,
        user_id,
      ]
    );

    // 7. Record migration version
    await setSetting(db, "db_version", MIGRATION_VERSION);

    return {
      success: true,
      branch_id: branchId,
      migrated_tables: migratedTables,
    };
  });
}