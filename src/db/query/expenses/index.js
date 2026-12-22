import { enqueueSync } from "../../../cloudSync/syncEvent";
import { normalizeRange } from "../../../utils/timeNavigatorHelpers";
import { getActiveContextSync, newUuid, withTransaction } from "../../utils";

export async function upsertExpense(
  db,
  {
    id,
    title,
    amount,
    category = null,
    category_id = null,
    note = null,
    payee = "",
    date,
  }
) {
  return withTransaction(db, async() => {
    const { company, user_id, branch } = getActiveContextSync();

    const now = new Date().toISOString();
    const expenseDate = date ? date.toISOString() : now;

    const expenseId = id || newUuid();
    const cleanAmount = parseFloat(amount) || 0;

    await db.runAsync(
      `
      INSERT INTO expenses (
        id,
        company,
        branch,
        created_by,
        updated_by,
        title,
        amount,
        category,
        category_id,
        note,
        payee,
        created_at,
        updated_at,
        date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        amount = excluded.amount,
        category = excluded.category,
        category_id = excluded.category_id,
        note = excluded.note,
        payee = excluded.payee,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by,
        date = excluded.date
      `,
      [
        expenseId,
        company,
        branch,
        user_id,
        user_id,
        title,
        cleanAmount,
        category,
        category_id,
        note,
        payee,
        now,
        now,
        expenseDate,
      ]
    );

    await enqueueSync(db,{
      model:"expenses",
      record_id:expenseId,
      operation:"upsert",
    })

    return expenseId;
  })
}

export async function getExpenses(db, timeState) {
    const { company, branch } = getActiveContextSync();

    if (!company) {
        return [];
    }

    const { startDate, endDate } = normalizeRange(timeState);

    if (!branch) {
        return db.getAllAsync(
            `
            SELECT *
            FROM expenses
            WHERE company = ?
                AND branch IS NULL
                AND date >= ?
                AND date < ?
                AND deleted_at IS NULL
            ORDER BY datetime(date) DESC
            `,
            [company, startDate, endDate]
        );
    }

    return db.getAllAsync(
        `
        SELECT *
        FROM expenses
        WHERE company = ?
            AND (branch IS NULL OR branch = ?)
            AND date >= ?
            AND date < ?
            AND deleted_at IS NULL
        ORDER BY datetime(date) DESC
        `,
        [company, branch, startDate, endDate]
    );
}

export async function getTransactionById(db, id) {
  return await db.getFirstAsync(
    `
    SELECT * FROM expenses
    WHERE id = ? 
    LIMIT 1
    `,
    [id]
  );
}

export async function deleteExpense(db, id) {
  const now = new Date().toISOString();

  if (!id) {
    throw new Error("Expense id is required");
  }

  await db.runAsync("BEGIN TRANSACTION");

  try {
    // 1️⃣ Soft delete (NOT hard delete)
    await db.runAsync(
      `
      UPDATE expenses
      SET deleted_at = ?, updated_at = ?
      WHERE id = ?
      `,
      [now, now, id]
    );

    await enqueueSync(db,{
      model:"expenses",
      record_id:id,
      operation:"delete",
    })

    await db.runAsync("COMMIT");

  } catch (error) {
    await db.runAsync("ROLLBACK");
    throw error;
  }
}

export async function getExpenseStats(db, timeState) {
    const { company, branch } = getActiveContextSync();

    if (!company) {
        return {
            count: 0,
            total: 0,
            average: 0,
            largest: 0,
            categories: [],
        };
    }

    const { startDate, endDate } = normalizeRange(timeState);

    const branchCondition = branch
        ? "AND (e.branch IS NULL OR e.branch = ?)"
        : "AND e.branch IS NULL";

    const params = branch
        ? [company, startDate, endDate, branch]
        : [company, startDate, endDate];

    const overallResult = await db.getFirstAsync(
        `
        SELECT
            COUNT(*) AS count,
            COALESCE(SUM(e.amount), 0) AS total,
            COALESCE(AVG(e.amount), 0) AS average,
            COALESCE(MAX(e.amount), 0) AS largest
        FROM expenses e
        WHERE e.deleted_at IS NULL
            AND e.company = ?
            AND e.date >= ?
            AND e.date <= ?
            ${branchCondition}
        `,
        params
    );

    const categoryStats = await db.getAllAsync(
        `
        SELECT
            COALESCE(c.name, 'Uncategorized') AS category,
            COALESCE(c.color, '#808080') AS color,
            COALESCE(c.icon, 'receipt') AS icon,
            COUNT(e.id) AS count,
            COALESCE(SUM(e.amount), 0) AS total
        FROM expenses e
        LEFT JOIN expense_categories c
            ON e.category_id = c.id
        WHERE e.deleted_at IS NULL
            AND e.company = ?
            AND e.date >= ?
            AND e.date <= ?
            ${branchCondition}
        GROUP BY e.category_id
        ORDER BY total DESC
        `,
        params
    );

    return {
        ...overallResult,
        categories: categoryStats,
    };
}



