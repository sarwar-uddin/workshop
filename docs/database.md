# Database

PostgreSQL 18, managed with Drizzle. Source of truth: `apps/api/src/db/schema.ts`. The applied SQL is in `apps/api/drizzle/`.

## Current ERD

```mermaid
erDiagram
    categories ||--o{ products : "has (optional)"

    categories {
        uuid id PK "uuidv7()"
        text name "unique, case-insensitive"
        timestamptz created_at
        timestamptz updated_at
    }

    products {
        uuid id PK "uuidv7()"
        text sku "unique, case-insensitive"
        text name
        text description "nullable"
        uuid category_id FK "nullable, ON DELETE RESTRICT"
        numeric price "numeric(12,2), >= 0"
        integer stock_quantity ">= 0, default 0"
        product_status status "active | archived"
        timestamptz created_at
        timestamptz updated_at
    }

    customers {
        uuid id PK "uuidv7()"
        text name
        text phone "unique, normalised: +?digits (6-15)"
        text email "nullable, unique, case-insensitive"
        text address "nullable"
        text notes "nullable"
        customer_status status "active | archived"
        timestamptz created_at
        timestamptz updated_at
    }
```

`customers` has no relationships yet; `orders` will reference it (M8).

## Planned tables

These come with their own slices, each in its own migration:

| Table | Purpose |
|-------|---------|
| `users` | Admin and staff accounts (M6) |
| `orders` | Order header, status lifecycle, server-calculated totals (M8) |
| `order_items` | Line items with a **price snapshot** taken at order time (M8) |
| `stock_movements` | Signed `quantity_delta` ledger: every stock change gets a row (M8/M9) |

## Constraints and why

| Constraint | Protects against |
|------------|------------------|
| `products_sku_lower_unique` (unique index on `lower(sku)`) | `ABC-1` and `abc-1` existing as two products |
| `categories_name_lower_unique` | Duplicate categories differing only by case |
| `customers_phone_unique` | The same phone number registered twice (the API normalises `01712-345 678` → `01712345678` first) |
| `customers_email_lower_unique` (on `lower(email)`) | Two customers with the same email in different case. Many customers may have no email (NULLs don't collide) |
| `customers_phone_format` | A phone that isn't 6–15 digits with an optional leading `+`, even from a script that bypasses the API |
| `*_not_blank` checks (`btrim(x) <> ''`) | Names, SKUs and emails that are empty or whitespace |
| `products_price_non_negative` | Negative prices |
| `products_stock_non_negative` | Selling stock you don't have, even if app code has a bug |
| FK `category_id` with `ON DELETE RESTRICT` | Deleting a category silently orphaning or deleting products |
| `products_category_id_idx` | Slow joins and filters by category (Postgres doesn't index FKs automatically) |

## Seed data

`pnpm --filter @workshop/api db:seed` adds 4 categories, 11 products and 4 customers. It includes edge cases on purpose: a product with no category, a free product, items out of stock, a low-stock item, an archived product, a customer without email, one with a `+880` number, and an archived customer. The seed can be re-run (existing rows are skipped), runs in a single transaction, and refuses to run when `NODE_ENV=production`.
