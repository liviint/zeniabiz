import { getActiveContextSync , newUuid, withTransaction} from "../../utils";
import { enqueueSync } from "../../../cloudSync/syncEvent";

export const upsertExpenseTemplate = async (db, template) => {
    return withTransaction(db, async () => {
        const {
            id,
            title,
            amount,
            category = null,
            category_id = null,
            payee = null,
            note = null,
        } = template;

        const { company, user_id, branch } = getActiveContextSync();

        if (!company || !user_id) {
            throw new Error("Missing active company or user context");
        }

        if (!branch) {
            throw new Error("No active branch selected");
        }

        const templateId = id || newUuid();
        const now = new Date().toISOString();

        if (id) {
            const existing = await db.getFirstAsync(
                `
                SELECT id
                FROM expense_templates
                WHERE id = ?
                    AND company = ?
                    AND deleted_at IS NULL
                LIMIT 1
                `,
                [id, company]
            );

            if (!existing) {
                throw new Error("Expense template not found");
            }
        }

        await db.runAsync(
            `
            INSERT INTO expense_templates (
                id,
                company,
                branch,
                title,
                amount,
                category,
                category_id,
                payee,
                note,
                created_at,
                updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

            ON CONFLICT(id) DO UPDATE SET
                title = excluded.title,
                amount = excluded.amount,
                category = excluded.category,
                category_id = excluded.category_id,
                payee = excluded.payee,
                note = excluded.note,
                updated_at = excluded.updated_at
            `,
            [
                templateId,
                company,
                branch,
                title,
                amount,
                category,
                category_id,
                payee,
                note,
                now,
                now,
            ]
        );

        await enqueueSync(db, {
            model: "expense_templates",
            record_id: templateId,
            operation: "upsert",
        });

        return templateId;
    });
};

export const getTransactionTemplates = async (db) => {
    const { company, branch } = getActiveContextSync();

    if (!company) {
        return [];
    }

    if (!branch) {
        return db.getAllAsync(
            `
            SELECT *
            FROM expense_templates
            WHERE company = ?
                AND branch IS NULL
                AND deleted_at IS NULL
            ORDER BY usage_count DESC, updated_at DESC
            `,
            [company]
        );
    }

    return db.getAllAsync(
        `
        SELECT *
        FROM expense_templates
        WHERE company = ?
            AND (branch IS NULL OR branch = ?)
            AND deleted_at IS NULL
        ORDER BY usage_count DESC, updated_at DESC
        `,
        [company, branch]
    );
};

export const getTransactionTemplateByid = async (db, id) => {
  const { company } = getActiveContextSync();

  return await db.getFirstAsync(
    `
    SELECT *
    FROM expense_templates
    WHERE id = ?
      AND company = ?
      AND deleted_at IS NULL
    `,
    [id, company]
  );
};

export const deleteTransactionTemplate = async (db, id) => {
  return withTransaction(db,async() => {
    const now = new Date().toISOString();

    await db.runAsync(
      `
      UPDATE expense_templates
      SET deleted_at = ?,
          updated_at = ?
      WHERE id = ?
      `,
      [now, now, id]
    );

    await enqueueSync(db,{
        model:"expense_templates",
        record_id:id,
        operation:"delete",
      })
    })
};