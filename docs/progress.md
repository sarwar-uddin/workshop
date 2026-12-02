# Progress

Tracks the build against the project's milestones and backlog. Hashes point at the merge commit for each slice.

## Milestones

| Milestone | Status |
|-----------|--------|
| M0 Bootstrap | Done (`cdcb6e5`) |
| M1 TypeScript foundation | Done (`cdcb6e5`) |
| M2 React fundamentals | Done (`59c76ac`) |
| M3 React architecture | Done (`b0af2a7`) |
| M4 PostgreSQL + schema | **In progress.** categories, products, customers done; remaining tables come with their slices |
| M5 Express API | Partly done: products API, validation, error contract. Pagination/filtering still to do |
| M6 Auth | Not started |
| M7 Products + customers | Products and customers APIs done, customers list/add/archive UI done; product UI to be rebuilt (items 10–11) |
| M8 Orders + transactions | Not started |
| M9 Inventory + dashboard | Not started |
| M10 Testing | **Started.** API integration harness (Vitest + Supertest, `workshop_test` DB) covering products, categories, health. Unit + Playwright to come |
| M11 Operations + deployment | **Started.** CI (GitHub Actions: typecheck, lint, build, API tests on Postgres 18) on every PR |
| M12 Delivery + release | Not started |

## Backlog status

- [x] 1. Bootstrap repository and tooling
- [x] 2. Docker Compose PostgreSQL environment
- [x] 3. Health endpoint *(dropped in the M3 refactor `cedce50`, restored with the test harness)*
- [x] 4. Shared API error contract (field `details` added in `44cc4fe`)
- [x] 5. Database schema and first migration (`faea9b0`)
- [x] 6. Seed data (`c1231c9`)
- [x] 7. Product repository/service (`e57e6f8`, `44cc4fe`)
- [x] 8. Product list API (`e57e6f8`)
- [x] 9. Product create/update API (`44cc4fe`)
- [ ] 10. Product list UI: a proper table, status/stock display, archived filter
- [ ] 11. Product form UI: React Hook Form + Zod, inline field errors, edit mode
- [x] 12–13. Customers API + UI: migration, CRUD (archive instead of delete), integration tests, list/add/archive page
- [x] 29. API integration tests: harness + products/categories/customers/health coverage. Every new endpoint adds its tests in the same slice
- [x] 34. CI: GitHub Actions on every PR and push to `main` (pulled forward)
- [ ] 14–37 (except 29, 34). Orders, inventory adjustments, dashboard, auth, tests, deployment and release

## Known gaps

- No unit tests or browser (Playwright) tests yet. The web app is still checked by hand.
- `GET /api/products` and `GET /api/customers` have no pagination, filtering or search.
- The product form is a minimal placeholder (item 11 replaces it).

## Next session: pick one direction

1. **Product UI + list querying (items 10–11), recommended:** filters (`status`, `categoryId`, `q`) and pagination on `GET /api/products` (then the same for customers), a real products table, and React Hook Form + Zod for the product and customer forms.
2. **Orders + stock movements (M8):** `orders`, `order_items` with price snapshots, and the `stock_movements` ledger, all written in one transaction. Customers now exist for orders to reference.
