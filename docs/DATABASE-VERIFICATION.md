# Connected database verification

## Latest connected evidence: 27 November 2026

The owner's successful rerun, report `database-2026-11-27T15-37-08-864Z.json`, verified `wood_factory_erp.public`: **all 16 consistency checks returned zero violations**. All six PostgreSQL acceptance groups passed: **15 tests passed, zero failed, zero skipped**, exit code zero. The JSON report was read directly and matches the supplied terminal output. Tests ran in disposable database `wood_erp_verify_e75198e1a25640aabf85e36bce2d99bb`; the live database was read only.

The earlier run exposed PostgreSQL 42702 in finance tax-policy sorting. Explicit, unique columns and table-qualified ordering fixed it. The two-version tax-policy regression and all previously failing finance/manufacturing/monthly/concurrency assertions now pass against PostgreSQL. No existing-data correction or additional schema migration was needed. This connected verification batch is complete for the tested rules and scenarios; it does not certify unrelated release checks or future database changes.

Run from the repository root in an ordinary Windows PowerShell terminal with Docker Desktop running:

```powershell
cd C:\Users\HP\source\wood-factory-erp
node scripts/verify-database.cjs
```

The optional second argument is the PostgreSQL container name (default `wood-factory-erp-postgres`). Node dependencies must already be installed in `apps/api`. The runner builds the API using `npm.cmd` on Windows, avoiding PowerShell's npm script execution-policy error.

## Existing factory database

The runner reads `DATABASE_URL` from the project `.env`, with process environment overrides. It runs every consistency query inside one **repeatable-read, read-only transaction**. It does not apply migrations, change balances, repair history or post sample documents to this database. Migration 018 is required; missing schema is a failed check, never a clean report. If 018 is absent, use the separate backup-first administration activation procedure in `PROGRAM-ADMINISTRATION.md` before rerunning.

Sixteen checks compare warehouse balances with signed inventory movements; global item quantity/value and average cost; production cost attribution with its authoritative sources; material movement links, return scope and return/waste limits; invoice line totals and stock links; obligations/settlements and allocation parties; treasury legs; and completed production costs and accepted quantities. Comparisons use PostgreSQL numeric arithmetic. Reports contain counts and at most 20 identifying references per check, with no passwords or connection URLs.

These checks detect specified contradictions; a clean result is not proof that every business rule or every external accounting balance is correct. PostgreSQL is authoritative for posted records; SQLite contains local drafts/outboxes and is not expected to mirror every server row. Existing SQLite smoke checks remain a separate validation step.

## Isolated transaction acceptance

The runner creates a **new** uniquely named `wood_erp_verify_<random UUID>` database using Docker and `template0`. It never accepts the live database as its test target, resets a volume, or reapplies the migration history to existing factory data. Container credentials are captured only in memory and are not printed or written to the report.

It installs pgcrypto in the disposable database's public schema and runs all six PostgreSQL suites sequentially. Each suite applies the complete numbered migration history in its own random schema. Coverage includes concurrent stock use, concurrent duplicate operations, retries, immutable accounting history, source costs, returns, allocation, wages, administration/session revocation, and accepted production through sale, delivery and payment. Monthly-finance fixtures also deliberately corrupt stock and source costs **only in their isolated schema**, and assert that consistency verification fails. The selling fixture verifies the full order-to-payment result passes the same checks.

The generated test database is retained; the runner prints its exact name so it can be inspected. It does not drop any database. Successful suites remove their own temporary schemas. An interrupted run can leave a schema in the generated database. Repeated runs therefore use extra disk space until the generated databases are reviewed and removed manually.

## Reading the result

Local reports are written under ignored `verification-results/database-<timestamp>.json`. Exit code zero requires both a clean read-only factory check and successful connected acceptance. `inconsistent` identifies detected mismatches; `failed` or `not_run` means no clean conclusion can be drawn. Preserve a backup and investigate reported references before authorizing any data correction; the tool never rewrites history to make the report pass.

Execution from the agent session remains blocked by local TCP/Docker pipe permissions. Earlier failed agent-run reports describe that access limitation. The successful owner-terminal run above supplies connected evidence and closes the previously pending rerun. No live data was changed by the verifier. The three report-control unit tests also pass.
