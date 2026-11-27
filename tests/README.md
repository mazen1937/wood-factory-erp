# Tests

For the combined read-only factory consistency audit and all six isolated PostgreSQL suites, run `node scripts/verify-database.cjs` from the repository root. See [database verification](../docs/DATABASE-VERIFICATION.md). The runner creates a new disposable database; it never posts test data to the configured factory database.

Run `npm test` from `apps/api`: it builds the API and runs `node:test` files under this directory. Compiled output must match source. Tests import API-local dependencies rather than requiring a second root installation.

The suite covers exact decimal/rounding, posting/replay/rollback, stock and order projections, current permissions, production/QC, monthly finance, price handling, boundary validation, role checks and bounded uploads/sign-in. Mocked PostgreSQL clients exercise orchestration; they do not prove the SQL itself.

Each PostgreSQL suite requires its own explicit disposable test database URL:

| Suite | Variable |
| --- | --- |
| `finance-postgres.test.cjs` | `FINANCE_TEST_DATABASE_URL` |
| `manufacturing-postgres.test.cjs` | `MANUFACTURING_TEST_DATABASE_URL` |
| `monthly-finance-postgres.test.cjs` | `MONTHLY_FINANCE_TEST_DATABASE_URL` |
| `order-stock-postgres.test.cjs` | `ORDER_STOCK_TEST_DATABASE_URL` |
| `selling-postgres.test.cjs` | `SELLING_TEST_DATABASE_URL` |
| `administration-postgres.test.cjs` | `ADMINISTRATION_TEST_DATABASE_URL` |

They create/drop random schemas, execute migrations and exercise actual transactions/concurrency. They skip without their URL; do not point them at live factory data. The HTTP route test binds/connects a loopback socket and requires the host to allow that operation.

From the repository root, run these .NET smoke programs:

```powershell
dotnet run --project tests/ProductionOutboxSmoke
dotnet run --project tests/OrderWorkspaceSmoke
dotnet run --project tests/ProductionUiSmoke
dotnet run --project tests/FinanceUiSmoke
dotnet run --project tests/AdministrationUiSmoke
```

UI smoke projects reference the current desktop project directly, avoiding stale manually compiled verification DLLs. They construct actual controls without restoring a real session. Finance also checks Arabic PDF generation and API URL configuration. A network advisory warning is not a passed vulnerability audit.

27 November audit: 176 non-socket Node checks pass, 5 PostgreSQL suites skip, all four .NET smoke programs pass. The unchanged HTTP route test fails with host socket EACCES. API startup also cannot reach PostgreSQL. See the current handoff for limitations and `docs/DEMO_SCENARIO.md` for the required connected walkthrough.

Administration follow-up supersedes those totals: **200 Node checks pass; six PostgreSQL suites skip; all five .NET smoke programs pass**. New coverage includes role authorization, stale edit rejection, last-admin/self-lockout protection, scrypt-compatible hashing, session version revocation, replay/rollback, redaction, read-only snapshots and actual administration UI behavior. The database suite remains opt-in and unexecuted here. See `docs/PROGRAM-ADMINISTRATION.md` for migration 018 and connected acceptance.
