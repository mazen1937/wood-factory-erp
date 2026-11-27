# Pre-release audit — 27 November 2026

## Scope and evidence

### Database consistency follow-up

**Complete for tested scope:** owner-terminal report `database-2026-11-27T15-37-08-864Z.json` records all 16 live checks passing with zero violations and all six connected acceptance groups passing (15 tests, zero failures/skips, exit zero). The report was read directly and matches the terminal output. Finance tax-policy sorting, concurrent stock consumption, retries, manufacturing/monthly reconciliation, administration and accepted production through payment all passed. This supersedes earlier connected-verification-blocked/pending statements below. Unrelated release findings remain open.

Added 16 read-only comparisons and a combined runner that creates a new disposable database for all six connected acceptance suites. Monthly/selling fixtures validate the same report, including detection of deliberate isolated corruption. API build and 203 non-socket Node tests pass. The separate owner-terminal connected run passed without skips. The existing factory database was read only; no live data repair was required. Execution and evidence rules: `DATABASE-VERIFICATION.md`.

### Administration tab batch — implemented after owner request

The former sidebar placeholder is now a complete administration slice: user create/edit/deactivate, six existing role grants/catalog, own-password change and administrator reset, last-admin/self-lockout protection, versioned sessions, factory settings/branding, searchable/paginated immutable administration audit/CSV and real status data. Backend checks are independent of UI visibility. This batch adds migration 018 and a backup-first activation script; earlier no-migration statements below are historical. Details: `PROGRAM-ADMINISTRATION.md`.

Validation for this batch: 200 Node checks pass; six opt-in PostgreSQL suites skip; new administration and four existing UI/SQLite smoke programs pass. Real Docker/database execution remains permission-blocked. New account/role/settings history is audited; this does not close the broader master-data change-audit finding A24. Neither a full custom permission designer nor device/backup/period-close workflows are claimed.

### Owner approval and access recheck — 27 November 2026

The owner has approved proceeding with all recommendations and documenting the decisions. This supersedes earlier Tier B permission holds: no repeat scope approval is required. Approval includes the recommended sequencing. Recommendations to defer risky workflow expansion until connected acceptance remain the authorized plan, rather than instructions to build every roadmap feature immediately.

Docker was opened by the owner. A fresh check reaches the engine pipe but returns **permission denied**, instead of the earlier missing-engine error. The unchanged HTTP test still fails with loopback EACCES. Opening Docker has not removed this session's execution restrictions. Verbal approval does not itself change filesystem/network permissions.

Outstanding prerequisites are access and factual business inputs, not another approval: connected PostgreSQL acceptance; actual eligible plank-item mapping and accounting settings; read-only Ultra profiling; and restore/print evidence. D01 remains implemented; D02 retains the shared-pool completion block until these inputs and validation are available; D03 defers new PO/quotation/partial-completion workflows until connected acceptance; D04 profiles Ultra before timber-model changes; D05 proceeds as separate increments after core validation. Original proposal tables below are retained as the decision history and should be read with this approval update.

Baseline: `b7b93de`. Avalonia desktop/.NET 8, NestJS API, PostgreSQL migrations 001–017 and SQLite outbox. The repository was clean before the audit. This matrix was created before implementation; statuses below reflect the final local verification. Tier A preserves existing business rules. Tier B proposals are not implemented without owner approval.

Baseline API and desktop builds pass. Node suite: 160 pass, 5 PostgreSQL tests skipped, 1 HTTP test fails with local socket EACCES. SQLite outbox smoke passes. Initial UI smoke checks fail because they load stale DLLs; current-source checks subsequently pass. Docker engine unavailable; npm vulnerability lookup and Excel materialization fail DNS. These are verification limits, not evidence of working database workflows or a clean dependency audit.

## Priority matrix

| ID | Priority | Module | Finding / client impact | Category | Effort | Tier | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A01 | P0 | Production/inventory | Material issues and returns lack the item-wide chronology guard used by receipts/sales; backdating changes historical moving-average cost. | Data Integrity | S | A | Fixed; issue/return backdating and same-day regression tests pass |
| A02 | P0 | Orders/engineering | Authenticated viewers can mutate orders, revisions, files and job sheets without a write role. | Security | S | B | Fixed with owner approval; all 11 mutation routes covered |
| A03 | P0 | Auth | Known signing-secret fallback is accepted in production. | Security | S | A | Fixed for production; weak/example secrets and unsafe bootstrap reject |
| A04 | P0 | Release validation | Real PostgreSQL migrations, deferred constraints, concurrency and connected full workflow have not passed here. | Data Integrity | M | A | Blocked: Docker engine unavailable; local sockets restricted |
| A17 | P0 | Sales | Manufactured completion can select an unrelated finished SKU instead of the job product code. | Data Integrity | S | A | Fixed; completion rejects mismatched job/item code before stock mutation |
| A05 | P1 | Orders | Accessory demand accepts fractional pieces despite whole-piece unit precision; material demand already rejects this. | Logic | S | A | Fixed; accessory unit precision checked before insertion; rollback tested |
| A06 | P1 | Test infrastructure | UI smoke projects referenced stale prebuilt verification DLLs, creating false failures and potentially false passes; now reference current desktop source. | Architecture | S | A | Resolved; stale test DLL reference, not a missing screen control |
| A07 | P1 | Master data | Item base unit is validated as arbitrary text rather than UUID; malformed input reaches PostgreSQL as a server error. | Logic | S | A | Fixed; invalid base-unit UUID rejects at DTO boundary |
| A08 | P1 | Attachments | Memory upload interceptors parse up to 100 × 20 MB before aggregate checking and authenticate only inside the handler. | Security | M | A | Fixed; guard precedes buffering and streaming aggregate quota tested |
| A09 | P1 | Auth | Login has no request throttling; synchronous scrypt and unbounded credential input can exhaust the API. | Security | M | A | Fixed; bounded credentials and per-address throttle; deployment concurrency limits still required |
| A10 | P1 | Allocation/costing | Monthly shared industrial pool allocation is not posted. Completion correctly blocks a nonzero shared pool instead of inventing product cost. | Missing Feature | L | B | Decision needed; no silent rule change |
| A11 | P1 | Period close | Period open/closed checks exist, but no complete authorized close/reopen/reconciliation workflow. | Missing Feature | L | B | Decision needed |
| A12 | P1 | Purchasing | Receipts and source-linked supplier invoices/payments exist; purchase requests, POs and promised lead-time workflow do not. | Missing Feature | L | B | Decision needed |
| A13 | P1 | Excel reference | Ultra.xlsx is identified but download fails DNS; data profiling and formula reconciliation cannot be claimed. | Data Integrity | M | A | Blocked; do not invent client data |
| A14 | P1 | Demo data | No repeatable isolated realistic demo seed; live local data and credentials must not be committed. | UX | M | A | Prepared opt-in synthetic master seed and exact demo scenario; SQL execution and Excel-based data blocked |
| A15 | P1 | Deployment | Desktop API URL is hardcoded localhost; no configured remote connection. | Architecture | S | A | Fixed; validated WOOD_ERP_API_URL retains existing local default |
| A16 | P1 | Finance/production | Full accepted batch/direct-cost completion only; shared pools and partial completion cannot be demonstrated as supported. | Missing Feature | L | B | Explicit existing limitation |
| A18 | P1 | Inventory | Warehouse rows repeat item-global value. UI currently labels it as total item value; it must not be summed as warehouse valuation. | UX | M | B | Documented; decide warehouse valuation model |
| A19 | P1 | Backup/recovery | SQL dumps exist locally but no demonstrated restore, attachment restore or deployment recovery exercise. | Architecture | M | A | Operational release gate |
| A20 | P1 | Dependencies | Vulnerability audit cannot reach registry; build success is not a vulnerability assessment. | Security | S | A | Blocked: DNS |
| A21 | P2 | Documentation | README and October handoff describe an obsolete foundation and omit current tests/limitations. | Architecture | S | A | Updated README, current handoff and discovery/acceptance notes |
| A22 | P2 | Test command | npm test invokes Jest although repository tests use node:test and compiled API. | Architecture | S | A | Fixed; npm test builds and executes actual node:test suite |
| A23 | P2 | Search/reporting | Inventory newest-250 and finance newest-1000 lists are capped; some histories are unbounded. Finance CSV/PDF and monthly UI pagination exist, but complete server pagination is absent. | Performance | M | B | Proposal only; preserve contracts |
| A24 | P2 | Master data/audit | No general master-data edit/deactivation UI or comprehensive who-changed-what audit. Finance/production have source actors and immutable records. | Missing Feature | M | B | Decision needed |
| A25 | P2 | Wood attributes | Item master lacks structured species/grade/moisture/dimensions; cut-list fields/attachments provide only partial representation. | Missing Feature | L | B | Decision needed; do not remodel from Excel |
| A26 | P2 | Wood units | Configurable base units exist, but no validated m³/board-foot/linear conversion layer. | Missing Feature | M | B | Decision needed; no assumed dimensions |
| A27 | P2 | Offcuts | Observed waste is source-linked and not charged twice; reusable offcut stock/lots are absent. | Missing Feature | L | B | Decision needed |
| A28 | P2 | Scheduling/QC | Stage/QC decisions exist; work-center capacity scheduling, batch/lot and moisture inspections do not. | Missing Feature | L | B | Roadmap proposal |
| A29 | P2 | Sales scope | Sales, delivery, invoice, discount, effective prices, tax policies, returns and payments exist; quotations and customer price tiers absent. | Missing Feature | M | B | Roadmap proposal |
| A30 | P2 | Alerts/import/export | Live shortage warnings and financial CSV/PDF exist; proactive overdue/late alerts, reorder levels, bulk imports/actions and inventory exports are missing. | Missing Feature | M | B | Roadmap proposal |
| A31 | P2 | Offline | Durable production/finance outbox exists; no complete every-10-second device sync/pull protocol, orders are online. | Architecture | L | B | Existing limitation |
| A32 | P2 | Desktop platform | Windows DPAPI session persistence; cross-platform claim and tablet/shop-floor usability not verified. | UX | M | A | Documented Windows session persistence and unverified tablet support |
| A33 | P3 | Finance compliance | No statutory e-invoice integration, full double-entry GL, FX or bank reconciliation; never claim otherwise. | Missing Feature | L | B | Accountant/owner roadmap |
| A34 | P3 | Architecture | Large desktop window partials, service-owned pools and coarse finance posting lock limit maintainability/throughput. | Architecture | L | A | Defer broad refactor until critical workflow validated |

## DECISIONS NEEDED FROM OWNER

| Decision | Proposal and reason | Affects | Risk | Recommendation |
| --- | --- | --- | --- | --- |
| D01 / A02 | Restrict all order/engineering writes to system_admin and production_manager. | All POST/PUT/DELETE orders routes; read access stays authenticated. | Other staff lose write access until a role matrix is agreed. | Approved by owner and implemented; all 11 write routes tested. |
| D02 / A10–11 | Approve monthly pool eligibility, settlement, rounding/residual policy and period close/reopen before implementation. | Product cost, WIP, stock valuation and accounting. | Incorrect financial rules would rewrite the meaning of posted cost. | Keep current fail-closed completion; do not demo pooled jobs as completed. |
| D03 / A12, A16, A29 | Prioritize POs, partial completions or quotations only after the existing order-to-cash flow passes connected acceptance. | New screens, statuses and posting contracts. | Large pre-demo workflow expansion. | Defer; explicitly scope the demo. |
| D04 / A25–28 | Agree structured timber attributes, dimension units, lot tracking and offcut reuse based on actual factory needs. | Item entry/model, stock and production. | Ambiguous conversions and over-engineering. | Profile Ultra first, then obtain a small approved specification. |
| D05 / A18, A23–24, A30–31 | Agree warehouse-value display, role/master-data management, pagination/export, alerts and full offline scope. | Screens, API responses and workflows. | Unapproved UI/process changes. | Separate follow-up increments; preserve working flows now. |

## Excel vs ERP gap list

Ultra.xlsx is the current reference, not a specification. Its 1,079,813-byte Library record was resolved, but readable text was unavailable and the byte transfer failed DNS. No sheets, prices, customer identities, formulas or mismatches have been verified. Consequently no client-specific seed or claimed Excel discrepancy is justified. The generic model gaps A25–29 are source-code findings, **not claims about this workbook**. Possible over-engineering relative to Excel remains unassessed.


## Final verification and delivery limits

Both API and desktop compile. All four desktop/SQLite smoke programs pass against the current source, including Arabic financial PDF generation and configurable API URL validation. Final non-socket Node suite: see current handoff for exact totals. The socket route check remains unchanged and fails with EACCES in this host; it is not reported as passed. Five PostgreSQL suites remain explicitly skipped. API startup itself reaches a PostgreSQL EACCES error, so no connected operator walkthrough was completed.

No live migrations, seed execution, account grants, business postings, client-data resets or external pushes were performed. The seed is opt-in, synthetic and unverified against PostgreSQL here. No changes were made to Ultra.

Git staging was attempted and failed: `.git/index.lock` cannot be created (permission denied). Changes therefore remain uncommitted. The current handoff lists logical commit groups; no commit SHA or successful push is claimed.

**Verdict: NOT READY TO SEND AS A VERIFIED CLIENT DEMO.** Code-level defects identified above are fixed, but database workflow/concurrency acceptance, Excel reconciliation, dependency advisory checks and restore/print/operator evidence are still required. Unapproved Tier B features remain proposals.
