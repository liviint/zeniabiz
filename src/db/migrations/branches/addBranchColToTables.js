import { addColumnIfNotExists } from "../helpers"

export const addBranchColToTables = async(db) => {
    await addColumnIfNotExists(
        db,
        "customers",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "expenses",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "expense_categories",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "expense_templates",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "products",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "inventory_batches",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "inventory_movements",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "payments",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "sales",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "sale_items",
        "branch",
        "TEXT"
    );

    await addColumnIfNotExists(
        db,
        "suppliers",
        "branch",
        "TEXT"
    );
}