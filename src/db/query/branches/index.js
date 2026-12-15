import { createInitialBranches } from "../../migrations";
import { getActiveContextSync } from "../../utils";

export const fetchAllBranches = async (db) => {
    const { company } =  await getActiveContextSync(db);

    return await db.getAllAsync(
        `
        SELECT
            branches.*,
            COUNT(
                CASE
                    WHEN branch_members.is_active = 1
                        AND branch_members.deleted_at IS NULL
                    THEN branch_members.uuid
                END
            ) AS members_count

        FROM branches

        LEFT JOIN branch_members
            ON branch_members.branch = branches.uuid

        WHERE branches.company = ?
            AND branches.deleted_at IS NULL

        GROUP BY branches.uuid

        ORDER BY
            branches.is_main DESC,
            branches.name ASC
        `,
        [company]
    );
};

export const fetchBranch = async (db,id) => {
    return await db.getFirstAsync(
        `
        SELECT
            branches.*,
            COUNT(
                CASE
                    WHEN branch_members.is_active = 1
                        AND branch_members.deleted_at IS NULL
                    THEN branch_members.uuid
                END
            ) AS members_count

        FROM branches

        LEFT JOIN branch_members
            ON branch_members.branch = branches.uuid

        WHERE branches.uuid = ?
            AND branches.deleted_at IS NULL

        GROUP BY branches.uuid
        `,
        [id]
    );
};

export async function ensureMainBranch(db) {
    // Ensure every company has a main branch
    await createInitialBranches(db);

    // Assign main branch only when no branch is selected
    await db.runAsync(`
        UPDATE app_session
        SET branch_uuid = (
            SELECT uuid
            FROM branches
            WHERE branches.company = app_session.company_uuid
                AND branches.is_main = 1
                AND branches.is_active = 1
                AND branches.deleted_at IS NULL
            LIMIT 1
        )
        WHERE branch_uuid IS NULL OR branch_uuid = '';
    `);
}