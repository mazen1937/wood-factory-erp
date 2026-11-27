# Wood Factory ERP

Arabic-first Windows desktop ERP for wood/furniture manufacturing. Avalonia/.NET 8 provides the interface and local drafts; the NestJS modular monolith and PostgreSQL own authoritative postings.

**Release status: not yet cleared for a client demo or live accounting.** See [the audit matrix](docs/AUDIT_PRIORITY_MATRIX.md) and [current handoff](HANDOFF_2026-11-27.md) for verified fixes, remaining decisions and blocked acceptance.

## Modules

| Module | Implemented | Limits |
| --- | --- | --- |
| Identity/administration/master data | User creation/editing/deactivation, existing role grants/catalog, password change/reset, versioned sessions, factory settings, administration audit, units/parties/warehouses | No custom-role designer or complete master-data change audit |
| Inventory | Moving-average receipts, production issues/returns, ledger search, linked demand/shortage projection | No reservations, reusable offcut stock or lots |
| Orders/engineering | Named orders, material/accessory requirements, multiple attachments, engineering revisions, child jobs and A3 job sheets | Online order creation; no quotations |
| Production | Start/hold/resume, consumption/waste, machine and worker cost, packaging, QC/reinspection | No capacity scheduling; QC alone does not create saleable stock |
| Completion/sales | Full-batch direct-cost receipt, saved prices, sale/delivery, discounts, configured tax snapshots, returns | Matching finished SKU required; shared pools block completion; no partial cost transfer |
| Finance | Source-linked payables, receivables, advances/allocations/refunds, cash/bank/transfers, internal invoices, monthly/order drill-down, CSV/PDF | No complete allocation/period close, statutory e-invoicing or double-entry GL |

Reports use live ledger projections. Units, production catalogs, rates, tax policies and selling prices are data-driven. Status codes remain application/schema contracts; configurable workflows need owner approval. Production/finance have durable SQLite outboxes; orders remain online and full device synchronization is not implemented.

## Setup and run

Requirements: Node 22+, npm, a .NET SDK that builds net8.0 plus .NET 8 runtime, Windows for DPAPI session persistence, and Docker Desktop/Linux containers or PostgreSQL 17. Arabic PDF generation uses system fonts including Arial.

From the repository root:

```powershell
Copy-Item .env.example .env
# Edit .env: database connection, unique signing secret and bootstrap password.
docker compose up -d postgres
Set-Location apps/api
npm.cmd ci
npm.cmd run start:dev
```

Start the API from `apps/api`: it loads `../../.env` relative to that directory. Health: `http://127.0.0.1:3000/api/health`. Listener defaults to loopback; set `API_HOST` explicitly for an intended server deployment. `NODE_ENV=production` requires an explicit database URL, a unique signing secret of at least 32 characters and safe optional bootstrap credentials. Configure TLS/proxy and overall connection limits for remote use.

**Migration safety:** Docker runs migrations 001–018 only on an empty data directory. It does not upgrade an existing volume. There is no general migration-history runner. Back up and establish the last applied migration; do not rerun all migrations or delete client volumes. Existing installations through 017 need migration 018 before starting the updated API. [Administration activation](docs/PROGRAM-ADMINISTRATION.md) includes a backup-first upgrade script and restart steps.

In another terminal at the repository root:

```powershell
dotnet restore apps/desktop/WoodFactoryErp.Desktop
dotnet run --project apps/desktop/WoodFactoryErp.Desktop
```

Desktop API defaults to `http://localhost:3000/api/`. Optionally set `WOOD_ERP_API_URL` in the desktop process environment before launch (the desktop does not read `.env`):

```powershell
$env:WOOD_ERP_API_URL='https://erp.example.com/api/'
dotnet run --project apps/desktop/WoodFactoryErp.Desktop
```

The URL must be HTTP(S), without embedded credentials, query or fragment; its trailing slash is normalized. Windows session tokens use current-user DPAPI. SQLite queues and session files live in the user's local application-data WoodFactoryErp directory.

## Credentials, roles and demo data

There are **no committed demo credentials**. Startup creates the explicitly configured bootstrap administrator only if the username does not exist. Changing `.env` does not reset an existing password. Remove bootstrap credentials after setup.

Order/engineering mutations require `system_admin` or `production_manager`, as approved by the owner. Reads remain authenticated. Production and finance retain their manager/operator/viewer checks; master-data writes and raw receipts remain administrator-only. Fine-grained sales/warehouse roles are not implemented.

Sign-in is bounded to 10 attempts per source address per fixed minute per API process. Multipart requests authorize before buffering. Existing 20 MB per-file/100 MB aggregate order-upload limits remain; the aggregate is enforced while streaming. Deployment needs appropriate overall connection/concurrency limits too.

Use [the isolated demo scenario](docs/DEMO_SCENARIO.md) and optional opt-in `database/postgres/demo/seed-master-data.sql`. These are synthetic fixtures, not an Ultra import, and the SQL seed has not been executed here. No legal tax rate or stock/cash opening is silently seeded.

## Build and test

```powershell
Set-Location apps/api
npm.cmd test
```

This builds the API then runs repository `node:test` tests, replacing the unused Jest command. The HTTP route check needs loopback socket access. Each PostgreSQL suite requires its corresponding variable below to name an explicitly disposable test database. Tests create random schemas, apply migrations and remove the schemas. Never provide the live factory database. Tests do not automatically use `.env`.

| Suite | Required environment variable |
| --- | --- |
| Finance | `FINANCE_TEST_DATABASE_URL` |
| Manufacturing | `MANUFACTURING_TEST_DATABASE_URL` |
| Monthly finance | `MONTHLY_FINANCE_TEST_DATABASE_URL` |
| Order stock | `ORDER_STOCK_TEST_DATABASE_URL` |
| Selling/completion | `SELLING_TEST_DATABASE_URL` |
| Administration | `ADMINISTRATION_TEST_DATABASE_URL` |

From the repository root:

```powershell
dotnet build apps/desktop/WoodFactoryErp.Desktop
dotnet run --project tests/ProductionOutboxSmoke
dotnet run --project tests/OrderWorkspaceSmoke
dotnet run --project tests/ProductionUiSmoke
dotnet run --project tests/FinanceUiSmoke
dotnet run --project tests/AdministrationUiSmoke
```

UI smoke projects reference current source and construct actual Avalonia forms without a real login. Finance smoke generates Arabic PDFs. They do not replace connected operator acceptance or physical A3 print review. The audit host's .NET SDK 9.0.201 builds with existing Avalonia analyzer/compiler and Windows-platform warnings. Run npm/.NET advisory checks in a network-enabled environment; failed downloads do not mean clean dependencies.

## Business invariants

PostgreSQL is authoritative; cached/pending data is not official. Linked effects commit atomically. Finance uses decimal strings/BigInt and SQL NUMERIC. Inventory/production quantities still use JSON numbers with four decimal places; changing large-value transport requires an approved API contract change.

Valuation is item-wide across warehouses. Warehouse rows repeat item-global value and label it as such; do not sum these as warehouse totals. Stock services lock the shared item valuation and reject movement dates before later stock movement. Posted corrections must be traceable, not destructive.

QC acceptance, finished receipt, saved price, sale, delivery, invoice and payment are distinct effects. Saving a price creates no revenue; collection creates no second sale. Finished receipt requires approved full-batch cost and matching product code. Unresolved shared monthly pools deliberately block automatic completion.

Before deployment, back up PostgreSQL, engineering storage and necessary outboxes, then prove restore/reconciliation. Keep `.env`, local dumps/archives and generated builds out of Git. See [the project contract](docs/PROJECT-CONTRACT.md), [open decisions](docs/OPEN-DECISIONS.md) and [the audit matrix](docs/AUDIT_PRIORITY_MATRIX.md).

## Connected database consistency verification

Run `node scripts/verify-database.cjs` from the repository root with Docker Desktop running. This audits the configured factory database read-only and runs migrations/concurrent-posting/retry/order-to-payment tests in a newly created disposable database. See [verification instructions and limitations](docs/DATABASE-VERIFICATION.md). A blocked or failed run does not certify database consistency.

## Quiet Timber UI architecture

Design B is applied to the existing presentation layer. See the [UI audit and quality gate](docs/UI_UX_REDESIGN.md) and [UI handoff](HANDOFF_UI_UX_REDESIGN.md). This does not supersede the connected-release limitations above.

`Resources/Design/Tokens.axaml` defines semantic Light/Dark brushes, typography and the embedded primary font. `Layout.axaml` holds layout/density/motion tokens and original icon geometries. `Components.axaml` and `Controls.axaml` style the existing Fluent controls. `Presentation/UiTheme.cs`, `DisplayPreferences.cs`, `UiTable.cs` and `MainWindow.Presentation.cs` contain presentation-only helpers, preferences, read-only table rendering and shell state. Existing handlers, validation, calculations and API/data contracts remain in their original code.

Open **المظهر وخيارات العرض** in the top bar to choose **حسب النظام / فاتح / داكن**, **مريح / مضغوط**, or reduced motion. Choices persist in the device-local `WoodFactoryErp/ui-preferences.json` under LocalApplicationData; they are independent of the business database and session store. App initialization restores them before creating the first window. Invalid preference JSON falls back to System/Comfortable. Palette switching is immediate; hover transitions are short and respect the reduced-motion policy.

The sidebar collapses below the shared breakpoint or through the menu button. Ctrl+K searches only the currently available navigation destinations; Enter opens the selection and Esc closes. Ctrl+F focuses an existing visible search selector. Ctrl+S is available where the fixed save bar appears and invokes the original enabled save action. Existing finance advanced visibility and module permissions are preserved.

To add a themed screen or component:

1. Reuse the existing workflow/handlers and preserve control names and data contracts.
2. Use `DynamicResource` semantic brushes and type/space/radius tokens. Add a new design value once to the shared dictionaries; never scatter per-view colors or geometry constants.
3. Compose `card`, `section`, `heading`, `label`, `primary`, `secondary`, `ghost`, `danger` and `numeric` classes. Within current MainWindow partials, use the shared Field/Card/ExecText helpers and UiTheme resource/automation helpers.
4. Associate labels and accessible names, retain focus/keyboard behavior and existing inline validation, and give icon-only actions a tooltip/name.
5. Review both themes and densities at 800/1280/1920. Re-run the smoke programs and the contrast tool. A styling change must not change a posting, total, retry or permission check.

Read-only tables keep their original string values/order. Shared UiTable rendering uses fixed headers, numeric alignment and a 100-row virtualization threshold; existing filters/paging stay with the current UI logic. Large-row container recycling and access to the final row are checked by the review tool.

The embedded **Noto Sans Arabic** font is distributed under **SIL Open Font License 1.1**; full notice, source URL and Git blob provenance are in [Assets/Fonts](apps/desktop/WoodFactoryErp.Desktop/Assets/Fonts/README.md). Segoe UI/Tahoma and optional Cascadia Mono/Consolas are system fallback names only. Icons are original geometric AXAML paths, with no external icon-library dependency or third-party icon license. Factory branding still uses the existing settings path.

To reproduce the actual-control review:

```powershell
dotnet build apps/desktop/WoodFactoryErp.Desktop
dotnet build tools/UiDesignPreview
dotnet run --project tools/UiDesignPreview --no-build -- --application .preview/application
node tools/UiDesignPreview/contrast.mjs
node tools/UiDesignPreview/application-gallery.mjs
```

Open `.preview/application/quiet-timber-gallery.html` directly. It is self-contained and requires no localhost server. The tool uses the installed desktop Skia renderer because Headless was unavailable offline; it does not restore a session or invoke API navigation. See [review instructions](tools/UiDesignPreview/README.md) for limitations and validation scope. Manual Narrator/high-contrast/OS scaling and connected populated-data acceptance remain required before broader release clearance.
