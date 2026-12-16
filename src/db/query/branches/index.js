import { createInitialBranches } from "../../migrations";
import { getActiveContextSync , newUuid, withTransaction} from "../../utils";
import { enqueueSync } from "../../../cloudSync/syncEvent";

export async function upsertBranch(
    db,
    {
        uuid,
        name,
        code,
        phone = null,
        email = null,
        address = null,
        is_active = 1,
    }
) {
    return withTransaction(db, async () => {
        const { company } = getActiveContextSync();

        if (!company) {
            throw new Error("No active company was found.");
        }

        const now = new Date().toISOString();

        const branchId = uuid || newUuid();

        const cleanName = name.trim();
        const cleanCode = code.trim().toUpperCase();

        // Ensure the branch exists and belongs to the active company
        // when updating.
        if (uuid) {
            const existingBranch = await db.getFirstAsync(
                `
                SELECT uuid
                FROM branches
                WHERE uuid = ?
                    AND company = ?
                    AND deleted_at IS NULL
                LIMIT 1
                `,
                [uuid, company]
            );

            if (!existingBranch) {
                throw new Error("Branch not found or unavailable.");
            }
        }

        // Check for duplicate branch codes within the company.
        const existingCode = await db.getFirstAsync(
            `
            SELECT uuid
            FROM branches
            WHERE company = ?
                AND UPPER(code) = ?
                AND deleted_at IS NULL
                AND uuid != ?
            LIMIT 1
            `,
            [company, cleanCode, branchId]
        );

        if (existingCode) {
            throw new Error(
                "This branch code is already being used by another branch."
            );
        }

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
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)

            ON CONFLICT(uuid) DO UPDATE SET
                name = excluded.name,
                code = excluded.code,
                phone = excluded.phone,
                email = excluded.email,
                address = excluded.address,
                is_active = excluded.is_active,
                updated_at = excluded.updated_at
            `,
            [
                branchId,
                company,
                cleanName,
                cleanCode,
                phone?.trim() || null,
                email?.trim() || null,
                address?.trim() || null,
                is_active,
                now,
                now,
            ]
        );

        await enqueueSync(db, {
            model: "branches",
            record_id: branchId,
            operation: "upsert",
        });

        return branchId;
    });
}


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


export async function deleteBranch(db, uuid) {
    if (!uuid) {
        throw new Error("Branch UUID is required.");
    }

    return withTransaction(db, async () => {
        const { company } = getActiveContextSync();

        if (!company) {
            throw new Error("No active company was found.");
        }

        const branch = await db.getFirstAsync(
            `
            SELECT uuid, is_main
            FROM branches
            WHERE uuid = ?
                AND company = ?
                AND deleted_at IS NULL
            LIMIT 1
            `,
            [uuid, company]
        );

        if (!branch) {
            throw new Error("Branch not found or unavailable.");
        }

        if (Number(branch.is_main) === 1) {
            throw new Error("The main branch cannot be deleted.");
        }

        const now = new Date().toISOString();

        // Soft-delete the branch.
        await db.runAsync(
            `
            UPDATE branches
            SET
                deleted_at = ?,
                updated_at = ?
            WHERE uuid = ?
                AND company = ?
                AND deleted_at IS NULL
            `,
            [now, now, uuid, company]
        );

        // Soft-delete its memberships and clear default assignments.
        await db.runAsync(
            `
            UPDATE branch_members
            SET
                deleted_at = ?,
                updated_at = ?,
                is_default = 0
            WHERE branch = ?
                AND deleted_at IS NULL
            `,
            [now, now, uuid]
        );

        await enqueueSync(db, {
            model: "branches",
            record_id: uuid,
            operation: "delete",
        });

        return uuid;
    });
}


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