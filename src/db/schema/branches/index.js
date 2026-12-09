export async function createBranchesTables(db) {
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS branches (
            uuid TEXT PRIMARY KEY,

            company TEXT NOT NULL,

            name TEXT NOT NULL,
            code TEXT NOT NULL,

            phone TEXT,
            email TEXT,
            address TEXT,

            is_main INTEGER NOT NULL DEFAULT 0,
            is_active INTEGER NOT NULL DEFAULT 1,

            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now')),
            deleted_at TEXT,

            FOREIGN KEY (company) REFERENCES companies(uuid)
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_branches_company_code
            ON branches(company, code)
            WHERE deleted_at IS NULL;

        CREATE UNIQUE INDEX IF NOT EXISTS idx_branches_main
            ON branches(company)
            WHERE is_main = 1 AND deleted_at IS NULL;

        CREATE INDEX IF NOT EXISTS idx_branches_company
            ON branches(company);

        CREATE INDEX IF NOT EXISTS idx_branches_active
            ON branches(company, is_active);

        CREATE TABLE IF NOT EXISTS branch_members (
            uuid TEXT PRIMARY KEY,

            branch TEXT NOT NULL,
            company_member TEXT NOT NULL,

            is_default INTEGER NOT NULL DEFAULT 0,
            is_active INTEGER NOT NULL DEFAULT 1,

            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now')),
            deleted_at TEXT,

            FOREIGN KEY (branch) REFERENCES branches(uuid),
            FOREIGN KEY (company_member) REFERENCES company_members(uuid),

        );
        CREATE UNIQUE INDEX IF NOT EXISTS idx_branch_members_unique_active
            ON branch_members(branch, company_member)
            WHERE deleted_at IS NULL;

        CREATE INDEX IF NOT EXISTS idx_branch_members_branch
            ON branch_members(branch);

        CREATE INDEX IF NOT EXISTS idx_branch_members_member
            ON branch_members(company_member);

        CREATE UNIQUE INDEX IF NOT EXISTS idx_branch_members_default
            ON branch_members(company_member)
            WHERE is_default = 1 AND deleted_at IS NULL;
    `);
}