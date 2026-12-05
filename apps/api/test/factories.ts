// Test data builders. Tests arrange rows directly in the database (fast, and
// independent of the endpoint under test), then act and assert over HTTP.

import { db } from "../src/db/client.js";
import { categories, customers, products } from "../src/db/schema.js";

export async function insertCategory(name = "Wallets") {
  const [row] = await db.insert(categories).values({ name }).returning();
  return row!;
}

let skuCounter = 0;

export async function insertProduct(overrides: Partial<typeof products.$inferInsert> = {}) {
  skuCounter += 1;
  const [row] = await db
    .insert(products)
    .values({
      sku: `TEST-${skuCounter}`,
      name: `Test product ${skuCounter}`,
      price: "100.00",
      ...overrides,
    })
    .returning();
  return row!;
}

let phoneCounter = 0;

export async function insertCustomer(overrides: Partial<typeof customers.$inferInsert> = {}) {
  phoneCounter += 1;
  const [row] = await db
    .insert(customers)
    .values({
      name: `Test customer ${phoneCounter}`,
      phone: `0170000${String(phoneCounter).padStart(4, "0")}`,
      ...overrides,
    })
    .returning();
  return row!;
}
