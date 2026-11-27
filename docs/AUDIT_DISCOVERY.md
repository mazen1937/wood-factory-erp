# Discovery and workflow review — 27 November 2026

Follow-up: the previously missing administration slice has now been implemented (users, existing role grants/catalog, password lifecycle/session revocation, factory contact settings, redacted immutable administration audit, status). See `PROGRAM-ADMINISTRATION.md`. The original completeness observations below describe the baseline and should not be read as claiming that the administration UI is still absent. Comprehensive master-data mutation auditing, custom permission definitions and device-bound sessions remain outside this slice.

This is a source/schema/contract review supported by local tests, not a completed connected factory pilot. The API cannot connect to PostgreSQL in this host, Docker's engine is unavailable, and the current Excel bytes cannot be retrieved. No claim of exhaustive execution or verified Excel parity follows from this report.

## System map

| Surface | Responsibility and principal sources |
| --- | --- |
| API startup | `main.ts`, AppModule, dotenv, global validation and loopback listener |
| Identity | AuthService, users/roles/user_roles, bootstrap, signed session and live role lookup |
| Master data | Units, warehouses, parties, items; stable UUIDs and language-neutral type/classification codes |
| Demand/engineering | Customer orders, materials/accessories, binary order attachments, engineering packages/revisions/files/recipe/cut-list parts |
| Production | Linked orders, catalog/routings, operations/events, material issues/returns/waste, workers/rates/wages/work cost, QC/acceptance |
| Valuation/finance | Item-global moving average plus warehouse quantities, finance documents/lines, debts/settlements/allocations/credits, treasury, completion, prices |
| Reporting | Availability projection, finance all-history totals, business-month SQL projections, source reconciliation and order drill-down |
| Desktop | MainWindow partials for orders, inventory, production/manufacturing, monthly finance and guided selling; A3 and internal financial PDF generators |
| Offline | ProductionOutbox reused for durable scoped commands/cache; official balances remain server-owned; complete sync/device protocol remains a target |
| Schema/contracts | PostgreSQL 001–017, SQLite contract, project/open-decisions documents and five reference DOCX contracts; older web-stack proposal is superseded by the approved desktop architecture |

Services use parameterized queries, explicit transactions and shared stock row locks; finance uses a coarse transaction advisory lock. Financial headers/lines/stock/obligations are protected by source links, uniqueness, immutable-history rules and deferred reconciliation triggers. These protections need real PostgreSQL verification; mocked rows cannot prove them.

## ERP pillar coverage

| Pillar | Status | Concrete gap / implication |
| --- | --- | --- |
| Warehouse | Partial | Raw/finished separation, stock and item-global moving average exist. No bin locations, reorder thresholds, timber grading/moisture, reusable offcuts or lot tracking. |
| BOM/routing | Partial | Versioned technical attachments, recipes/cut-list parts, jobs and routes exist. No cutting optimizer or capacity scheduler. The later simplified cut-list workflow intentionally omits board dimensions; do not reintroduce mandatory entry from an older design. |
| Sales | Partial | Customers/orders, effective prices, discount/tax snapshots, sale/return/delivery/invoice/collection exist. Quotes and price tiers are absent. |
| Purchasing | Partial | Suppliers, receipt, source-linked supplier invoice and payment exist. No purchase request/PO/lead-time workflow. |
| Costing/WIP | Partial | Actual direct material/work/wage/packaging, accepted goods and full-batch completion exist. Shared pool allocation/period-close implementation remains open; no false zero-cost completion. |
| Quality | Partial | Accepted/rejected decisions and bounded reinspection exist. No lot/moisture/grade inspection plan. |
| Permissions/audit | Partial | Backend roles, current grants and actor-linked finance/production history exist; order write gap fixed. Comprehensive permission administration/master audit is absent. |
| Reporting | Implemented for current slices | Live SQL, monthly filters, order drill-down, exceptions and financial PDF/CSV. Some API lists cap history; not all are server-paginated. No static chart was found masquerading as a posted-ledger total in the reviewed screens. |
| Alerts | Partial | Demand shortages and refresh exist. No comprehensive reorder/late/overdue notification system. |
| Search/bulk/import/export | Partial | Searchable selectors, inventory search, monthly pagination and finance exports exist. General import/bulk/stock-export capability is absent. |

## End-user workflow findings

| Role / path | Existing behavior | Friction, missing step or required decision |
| --- | --- | --- |
| Sales clerk: order → linked job | One confirmed order records requirements/attachments and permits multiple named jobs; job inherits parent product/schedule. | No quotation stage. Owner-approved write restriction currently needs manager/admin; dedicated sales-entry permissions require a later role decision. |
| Warehouse: demand → receipt → issue | Confirmation computes shortages without issuing stock. Receipt adds quantity/value; a production issue creates exactly one stock movement and cost source. | Shortage is a projection, not a reservation or automatic PO. Typed units must agree; old untyped board totals remain explicitly unchecked. |
| Production manager: job → work/QC | Cost-focused sections capture work and wages; holds require reasons; QC rejects do not create saleable goods. | Full batch must reach accepted/ready-for-costing before the current completion path. Capacity planning and partial completion need approval. |
| Sales/accounting: finished receipt → price → sale → collection | Approved completion transfers cost; saved price has no revenue; sale handles stock/COGS; invoice/delivery/payment do not repeat the sale. | User must select the matching finished SKU; the server now rejects mismatch. Explicit tax policy is required. Pooled jobs remain blocked. |
| Purchasing/accounting: receipt → supplier invoice → payment | Invoice links original receipt rather than receiving stock again; settlement does not add another expense. | PO/lead-time management absent. Generic direct expenses must not be reused for already captured production costs. |
| Reviewer: month → order → sources | Business-date totals and linked activities, search/pagination and reconciliation diagnostics exist. | Mixed activity amounts are not additive. Some history is capped. Final profit/closed-period assurance cannot be claimed before allocation/close. |
| Shop floor/tablet | Actual Arabic controls are exercised by smoke checks; current source retains its navigation and searchable controls. | No connected operator observation or tablet/touch validation; Windows desktop and physical A3 review remain the tested deployment direction. |

## Dynamic behavior and redundant paths

Units, parties, warehouses, items, stage catalogs, labor rates, tax policies and saved prices already come from master/configuration data. SQL reports are live projections. The audit adds a configured desktop endpoint and reusable bounded upload storage. It does not invent workflow configurability or remove historical agreement/advanced finance controls: those are user-facing contracts and need owner approval.

Finance's parameterized command execution, shared form builder and work-cost implementation already serve several similar operations. Replacing these with new modules immediately before acceptance would add risk. Large partial-window classes, service-owned pools, hardcoded presentation labels and coarse posting serialization are maintainability work for a measured follow-up, not evidence that every process should be merged.

## Security and operational boundaries

The desktop bearer token is stored with Windows DPAPI, not a browser cookie; classic cookie-based CSRF is not the desktop's primary authentication mechanism. SQL parameters, DTO validation, UUID validation and role checks protect reviewed entry points. Downloaded attachments use attachment disposition and nosniff. This is not a pentest or an antivirus inspection of uploaded Office/design/archive contents.

Fixed gaps: order-write permissions, pre-upload authorization, aggregate buffering, credential length/throttle, production signing-secret configuration and default listener exposure. Remaining boundaries: no token revocation list/logout invalidation before expiry beyond live user/role checks, no MFA, single-process throttle, no global upload concurrency quota, no dependency advisory results, and no proven restore/monitoring/deployment topology. `.env`, storage and local dumps are excluded from tracked source; no credential values were copied into this audit.

## Excel evidence

Current Ultra.xlsx is identified, but content is unavailable because byte transfer fails DNS and read produced no extracted text. No verified field/formula gap list, client-specific seed, rate comparison or over-engineering conclusion can be supplied. Structured species/grade/moisture/conversion gaps above are repository observations, not claims about what this Excel actually contains. Keep Ultra read-only and finish profiling before migration/model decisions.

Priorities, owner proposals, status and release verdict are in `AUDIT_PRIORITY_MATRIX.md`; reproducible execution steps and exact evidence are in the current root handoff.
