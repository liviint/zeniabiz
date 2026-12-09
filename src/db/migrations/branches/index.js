import { newUuid } from "../../utils";

async function createInitialBranch(db, companyId) {
    // Check whether this company already has a main branch
    const existing = await db.getFirstAsync(
        `
        SELECT uuid
        FROM branches
        WHERE company = ?
            AND is_main = 1
            AND deleted_at IS NULL
        LIMIT 1
        `,
        [companyId]
    );

    if (existing) return existing;

    const branchId = newUuid();

    await db.runAsync(
        `
        INSERT INTO branches (
            uuid,
            company,
            name,
            code,
            is_main,
            is_active
        )
        VALUES (?, ?, ?, ?, 1, 1)
        `,
        [
            branchId,
            companyId,
            "Main Branch",
            "MAIN"
        ]
    );

    return { uuid: branchId };
}

export async function createInitialBranches(db) {
    const companies = await db.getAllAsync(`
        SELECT uuid FROM companies
    `);

    for (const company of companies) {
        await createInitialBranch(db, company.uuid);
    }
}