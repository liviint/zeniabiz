import { withTransaction } from "../../utils";
import { enqueueSync } from "../../../cloudSync/syncEvent";

const branchTables = [
    "sales",
    "sale_items",
    "payments",
    "inventory_batches",
    "inventory_movements",
    "expenses",
    "purchases",
];

export async function migrateToMainBranch(db, company, user_id) {
  return withTransaction(db, async () => {

    if (!company || !user_id) {
      throw new Error("Company and user_id are required");
    }

    // 1. Find Main Branch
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

    if (!mainBranch) {
      throw new Error(`Main Branch not found for company: ${company}`);
    }

    const branchId = mainBranch.id;

    

    // 2. Migrate existing branchless records
const migratedTables = [];

for (const tableName of branchTables) {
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

  if (records.length === 0) {
    continue;
  }

  // Assign records to Main Branch
  await db.runAsync(
    `
    UPDATE "${escapedTableName}"
    SET branch = ?
    WHERE company = ?
      AND branch IS NULL
    `,
    [branchId, company]
  );

  // Queue records for cloud synchronization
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

    // 3. Set Main Branch as current session branch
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

    return {
      success: true,
      branch_id: branchId,
      migrated_tables: migratedTables,
    };
  });
}