import { withTransaction } from "../../utils";
import { enqueueSync } from "../../../cloudSync/syncEvent";

const branchTables = [
    "sales",
    "sale_items",
    "payments",
    "inventory_batches",
    "inventory_movements",
    "expenses",
];

export async function migrateToMainBranch(db, company, user_id) {
  console.log("[MainBranch Migration] Starting...");
  console.log("[MainBranch Migration] Company:", company);
  console.log("[MainBranch Migration] User:", user_id);

  return withTransaction(db, async () => {
    try {
      if (!company || !user_id) {
        console.error("[MainBranch Migration] Company and user_id are required");
        throw new Error("Company and user_id are required");
      }

      // 1. Find Main Branch
      console.log("[MainBranch Migration] Looking for Main Branch...");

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

      console.log("[MainBranch Migration] Main Branch result:", mainBranch);

      if (!mainBranch) {
        throw new Error(`Main Branch not found for company: ${company}`);
      }

      const branchId = mainBranch.id;

      console.log("[MainBranch Migration] Main Branch ID:", branchId);

      // 2. Migrate existing branchless records
      const migratedTables = [];

      for (const tableName of branchTables) {
        console.log(`[MainBranch Migration] Checking table: ${tableName}`);

        const escapedTableName = tableName.replace(/"/g, '""');

        // Get existing branchless records
        const records = await db.getAllAsync(
          `
          SELECT id
          FROM "${escapedTableName}"
          WHERE company = ?
            AND branch IS NULL
          `,
          [company]
        );

        console.log(
          `[MainBranch Migration] ${tableName}: Found ${records.length} branchless records`
        );

        if (records.length === 0) {
          console.log(`[MainBranch Migration] ${tableName}: Nothing to migrate`);
          continue;
        }

        // Assign records to Main Branch
        const updateResult = await db.runAsync(
          `
          UPDATE "${escapedTableName}"
          SET branch = ?
          WHERE company = ?
            AND branch IS NULL
          `,
          [branchId, company]
        );

        console.log(
          `[MainBranch Migration] ${tableName}: Updated ${updateResult.changes} records`
        );

        // Queue records for cloud synchronization
        let queuedCount = 0;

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

          queuedCount++;
        }

        console.log(
          `[MainBranch Migration] ${tableName}: Queued ${queuedCount} sync events`
        );

        migratedTables.push({
          table: tableName,
          records: records.length,
        });
      }

      // 3. Set Main Branch as current session branch
      console.log("[MainBranch Migration] Updating active session branch...");

      const sessionResult = await db.runAsync(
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

      console.log(
        "[MainBranch Migration] Session update result:",
        sessionResult.changes
      );

      const result = {
        success: true,
        branch_id: branchId,
        migrated_tables: migratedTables,
      };

      console.log("[MainBranch Migration] Completed successfully:", result);

      return result;

    } catch (error) {
      console.error(
        `[MainBranch Migration] Failed for company ${company}:`,
        error
      );

      throw error;
    }
  });
}