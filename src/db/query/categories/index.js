import { getActiveContextSync, newUuid, withTransaction } from "../../utils";
import { enqueueSync } from "../../../cloudSync/syncEvent";

export const getCategoryById = async (db, id) => {
  const { company } = getActiveContextSync();

  return db.getFirstAsync(
    `
    SELECT *
    FROM expense_categories
    WHERE id = ?
    AND company = ?
    AND deleted_at IS NULL
    LIMIT 1
    `,
    [id, company]
  );
};

export const getCategories = async (db) => {
    const { company, branch } = getActiveContextSync();

    if (!company) {
        return [];
    }

    if (!branch) {
        return db.getAllAsync(
            `
            SELECT *
            FROM expense_categories
            WHERE company = ?
                AND branch IS NULL
                AND deleted_at IS NULL
            ORDER BY name ASC
            `,
            [company]
        );
    }

    return db.getAllAsync(
        `
        SELECT *
        FROM expense_categories
        WHERE company = ?
            AND (branch IS NULL OR branch = ?)
            AND deleted_at IS NULL
        ORDER BY name ASC
        `,
        [company, branch]
    );
};

export const upsertCategory = async (
    db,
    { id, name, color, icon }
) => {
    return withTransaction(db, async () => {
        const { company, user_id, branch } = getActiveContextSync();

        if (!company || !user_id) {
            throw new Error("Missing active company or user context");
        }

        const now = new Date().toISOString();
        const categoryId = id || newUuid();

        const cleanName = name?.trim();

        if (!cleanName) {
            throw new Error("Category name is required");
        }

        if (id) {
            const existing = await db.getFirstAsync(
                `
                SELECT id
                FROM expense_categories
                WHERE id = ?
                    AND company = ?
                    AND deleted_at IS NULL
                `,
                [id, company]
            );

            if (!existing) {
                throw new Error("Category not found");
            }
        }

        const duplicate = await db.getFirstAsync(
            `
            SELECT id
            FROM expense_categories
            WHERE company = ?
                AND branch = ?
                AND LOWER(name) = LOWER(?)
                AND deleted_at IS NULL
                AND id != ?
            LIMIT 1
            `,
            [company, branch, cleanName, categoryId]
        );

        if (duplicate) {
            throw new Error("A category with this name already exists in this branch");
        }

        await db.runAsync(
            `
            INSERT INTO expense_categories (
                id,
                company,
                branch,
                name,
                color,
                icon,
                created_at,
                updated_at,
                deleted_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                color = excluded.color,
                icon = excluded.icon,
                updated_at = excluded.updated_at
            `,
            [
                categoryId,
                company,
                branch,
                cleanName,
                color,
                icon,
                now,
                now,
            ]
        );

        await enqueueSync(db, {
            model: "expense_categories",
            record_id: categoryId,
            operation: "upsert",
        });

        return categoryId;
    });
};

export const deleteCategory = async (db, id) => {
  return withTransaction(db,async() => {
    const { company, user_id } = getActiveContextSync();

    if (!company || !user_id) {
      throw new Error("Missing active company or user context");
    }

    const now = new Date().toISOString();

    const usage = await db.getFirstAsync(
      `SELECT COUNT(*) as count FROM expenses WHERE category_id = ?`,
      [id]
    );

    if (usage.count > 0) {
      throw new Error("Cannot delete category in use");
    }

 
    await db.runAsync(
      `
      UPDATE expense_categories
      SET deleted_at = ?, updated_at = ?
      WHERE id = ?
      `,
      [now, now, id]
    );

    await enqueueSync(db,{
      model:"expense_categories",
      record_id:id,
      operation:"delete",
    })

  })
};