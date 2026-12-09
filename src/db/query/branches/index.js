import { createInitialBranches } from "../../migrations";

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