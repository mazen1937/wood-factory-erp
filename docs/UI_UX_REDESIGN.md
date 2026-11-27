# Wood Factory ERP — UI/UX redesign

Status: **Design B (Quiet Timber) applied to the existing presentation layer, 27 November 2026.** Automated visual and workflow verification is complete as documented below. Full connected demo acceptance and manual assistive-technology review are not certified.

The owner selected B in chat. No further design-selection approval is pending. No backend source, business model, API contract, calculation, validation rule, database, migration, seed data, session protection or outbox implementation was changed by this redesign. The working tree already contained unrelated backend/test changes at the start; they remain separate and uncommitted.

## Applied implementation

- Warm off-white / deep charcoal surfaces and muted forest accent, shared semantic theme dictionaries, embedded Noto Sans Arabic, consistent type/space/radius tokens and reusable component styles.
- Light, Dark and System; Comfortable and Compact; sidebar preference; reduced motion. UI-only JSON is read before the first window and never uses the business database.
- Right-hand adaptive sidebar with the same destinations, selected state, consistent original geometric icons, collapsed tooltips and accessible names. Factory branding and role visibility remain driven by the existing code.
- Ctrl+K opens a searchable list of currently visible, enabled navigation destinations. It invokes their existing buttons; it is not a new cross-module entity-search API. Enter activates, Esc closes, and background input is covered while open.
- Existing single-save forms receive a fixed action bar. Ctrl+S invokes the original button and mirrors its enabled guard. Current status/validation messages remain visible in the bar. Ctrl+F focuses an existing visible search control. No new record, discard or posting behavior was invented.
- Existing master-data fields have top labels and adapt from two columns to one. Orders/jobs and production/finance/admin sections share cards, readable headings, labeled controls, calm feedback and empty/loading presentation. Current hidden/advanced sections stay controlled by the original workflow.
- Shared read-only tables use fixed headers, numeric alignment, row states, semantic colors and a useful empty state. Above 100 rows they virtualize; small tables retain their simple logical tree. Existing filtering, order, paging, values and totals are unchanged.
- Short hover feedback, immediate palette switching, Windows reduced-motion preference plus an explicit override, polite status announcements and success/error notifications from the existing Notice feedback path. Existing confirmations and validation still decide whether an action can run.
- Dialogs inherit the same theme/type and have a bounded scroll viewport and Esc close behavior. No existing fields or confirmations were removed.

## Discovery and audit findings

Source inventory: Avalonia **12.1.4**, .NET **8**, FluentTheme. The baseline desktop build (`dotnet build apps/desktop/WoodFactoryErp.Desktop --no-restore`) passed with **0 warnings / 0 errors**. Production has one AXAML Window and one Application dictionary, no reusable view/resource/component files, and many runtime-created panels/dialogs in partial MainWindow classes. Discovery is a source audit; authenticated end-to-end execution and screenshots of every existing screen remain pending. Arabic text is valid UTF-8; the shell's terminal rendering can display it incorrectly, so no encoding repair is warranted.

| Priority | Finding / evidence | Planned presentation-only treatment |
| --- | --- | --- |
| P1 | App.axaml loads only FluentTheme; no semantic design foundation | Shared theme dictionaries, semantic tokens and component styles |
| P1 | MainWindow has a fixed 220 px sidebar, 900 px minimum width and a 24 px outer margin | Adaptive shell; all current destinations retained; compact navigation tooltips |
| P1 | MainWindow.axaml.cs is ~1,790 lines; UI creation and API operations share partial classes | Isolate presentation resources; preserve handler names, input controls and bindings |
| P1 | Card/ExecText/ExecInput helpers duplicate visual constants across dynamic screens | Token-backed shared recipes, with no changes to posting/validation paths |
| P1 | Literal status colors in MainWindow, ProductionExecution, SalesFinance, MonthlyFinance and OrderStockAvailability | Semantic status foreground/background pairs plus existing explanatory text |
| P1 | Master-data forms use label/input columns and default theme presentation | Consistent top labels, grouping, keyboard order and accessible names |
| P1 | Long production, wage, order and finance forms share a full-page scroll | Keep section order and all actions reachable; improve hierarchy and action visibility |
| P1 | Finance/monthly/shortage tables use hand-built rows rather than a single styled table | Shared row/header/numeric presentation; preserve search and paging contracts |
| P1 | No UI theme/density preference mechanism is present | Separate UI settings file, System/Light/Dark and Comfortable/Compact; pending rollout |
| P1 | 800 px windows are below the current minimum; several horizontal form/tool bars have fixed widths | Review every source view at 800/1280/1920 and text scaling after selection |
| P2 | Default home page is a welcome/status message, without a data dashboard | Improve existing welcome/wayfinding; real operational KPIs require confirmed existing data sources |
| P2 | No consistent icon set, title hierarchy, empty-state or feedback presentation | One icon family, token-based type scale and common status/empty recipes |
| P2 | Motion/reduced-motion and comprehensive accessibility evidence is absent | Short state transitions; preserve focus; test keyboard and Narrator during implementation |

No P0 runtime defect was verified during this source-only phase. Accessibility risks are not being represented as completed runtime tests.

### Complete presentation source inventory and navigation map

| Source | Current UI / workflows | Condition at discovery (historical baseline) |
| --- | --- | --- |
| App.axaml; App.axaml.cs; Program.cs | Fluent bootstrapping, system theme, MainWindow lifetime | Existing startup untouched; new dictionaries are dormant |
| MainWindow.axaml | Login; home; master-data tabs (units, warehouses, parties, items); receipts/balances/movements; legacy order/job controls | Source audited; three separate order-workspace design previews created |
| MainWindow.axaml.cs | Login/session, panel switching, master-data forms, inventory renderers, legacy order/job renderers | Unchanged, including pre-existing uncommitted edits |
| OrderWorkspace.cs | Search parent order → create/view tab or linked-job/PDF tab; numbered field/file/material/accessory sections; show/hide detail | Unchanged; preview shows representative first sections only |
| CompleteOrder.cs | Attachment draft rendering, quick customer dialog content, confirmed-order details | Unchanged |
| JobOrder.cs | Child-job creation, inherited parent data, job-sheet loading/editor | Unchanged |
| OrderStockAvailability.cs | Confirmation stock notice; per-order shortage cards; quick master-item Window | Unchanged |
| InventorySearch.cs | Debounced inventory search, catalog/ledger results, retained shortage expansion | Unchanged |
| ProductionExecution.cs | Production panel; progress/materials/wages/quality/cost/history tabs; pickers, queue and outcome feedback | Unchanged; hidden historical controls must stay hidden |
| ManufacturingWorkspace.cs | Current cost-focused production; cutting, edging, assembly, packing tabs; worker registry, wages and cost history | Unchanged; preserve current cost-focused workflow, not hidden legacy progress |
| GuidedSales.cs | Guided sale → product/completion → price/tax/discount → post/deliver → later receipts/delivery; quick-item dialog; advanced toggle | Unchanged; preserve default three-tab and advanced-view behavior |
| SalesFinance.cs | Generated forms for sales/receipts/refunds/allocations/suppliers/payables/expenses/purchase/invoice/delivery/return/reversal/transfers/openings; reports/config/queue | Unchanged; preserve outbox/retry/idempotency behavior |
| MonthlyFinance.cs | Monthly summary/cards, activity filters/paging/export and nested source/order detail Windows | Unchanged |
| Administration.cs | Users/roles/settings/audit/system status; own-password and admin-reset confirmation dialogs | Unchanged; current permission visibility and confirmations must remain |
| Documents/FinanceDocumentPdf.cs; Documents/ProductionWorkOrderPdf.cs | Existing financial PDF / A3 job-sheet exports | Excluded from screen redesign unless separately requested; export content untouched |
| ApiConnection.cs; ProductionOutbox.cs; Security/SessionStore.cs | API configuration, queue persistence, protected sessions | Excluded: no design changes |

There are no additional production Views, UserControls, Windows or style dictionaries on disk beyond this inventory. Runtime-generated child forms/dialogs are represented by their source above. Source exclusions cover `bin`/`obj`. No connected workflow was exercised with live data during preview generation.

Current visible shell destinations: Home → Master data → Inventory → Orders/job sheets → Production/WIP → Sales/finance → Administration → Own password → Sign out. Reports and finance settings remain inside Sales/finance. Purchasing appears through receipts and finance forms, not as a separate module. Do not add a new module destination by inventing a backend feature.


## Design system and architecture

| Location | Responsibility |
| --- | --- |
| Resources/Design/Tokens.axaml | Light/Dark semantic brushes, primary font, type scale, base spacing/radius and control sizes |
| Resources/Design/Layout.axaml | Layout, density/padding, table and motion tokens, original icon geometries |
| Resources/Design/Components.axaml | Base button/input/card/badge/text recipes |
| Resources/Design/Controls.axaml | Interactive/disabled/focus/placeholder states, native-control refinements, tables, expanders, responsive shell |
| Presentation/UiTheme.cs | Dynamic-resource helpers, label/automation associations, status/notification presentation and dialog viewport helpers |
| Presentation/DisplayPreferences.cs | Device-local display choices; startup restore, atomic JSON save, fallback and motion policy |
| Presentation/MainWindow.Presentation.cs | Shell, accessible navigation palette, responsive fields, existing-action forwarding and home shortcuts |
| Presentation/UiTable.cs | Read-only row presentation and virtualization; never calculates data |
| App.axaml; App.axaml.cs | Exactly one FluentTheme, shared resources/styles, preferences applied before MainWindow creation |

FluentTheme remains the only base theme. Core packages remain Avalonia 12.1.4 on .NET 8. No new theme-library or framework migration was introduced. Template refinements match the installed 12.1.4 TextBox and Expander part names; update them deliberately when changing Avalonia versions.

The primary accent is restrained forest green: appropriate to manufacturing/timber, low-fatigue and used for main actions, focus and current navigation. Light surfaces are warm off-white; Dark surfaces avoid pure black. Theme brushes use DynamicResource in AXAML and equivalent resource bindings in generated C# controls. There are no literal colors/font sizes/spacing/radii left in the existing view files; primitive values live in shared resources. Structural table column constraints/window bounds are presentation layout constraints, not business rules.

Typography: Display 32, Title 26, Heading 20, Subheading 17, Body/Numeric 14, Small/Label 13, Caption 12. Noto Sans Arabic is embedded as an unmodified variable font under SIL OFL 1.1; full copyright/license and exact Git blob provenance are beside the font in Assets/Fonts. Segoe UI/Tahoma are fallback family names only; no system font files were copied. Optional numeric text uses locally available Cascadia Mono/Consolas fallback.

Spacing is 4/8/16/24/32; radius is 4/8/12. Elevation uses surfaces and restrained borders, not heavy shadows. Comfortable controls have a 44 px floor; Compact uses a 32 px floor with reduced input/button/table-cell padding. Card padding and section gaps also change at runtime. Viewport size and density are independent. Narrow windows collapse navigation and reflow master-data fields; users can also request a collapsed sidebar on wider windows.

Motion: 150 ms brush transitions with CubicEaseOut, no layout-size animation and no decorative looping effects. Theme changes force zero transition duration while switching. Reduce motion is explicit and also respects Windows client-area animation preference when settings are applied. No OS settings are changed. Native OS preference changes while running should be included in manual acceptance.

Component state contract: Fluent controls retain native focus/keyboard/validation behavior; shared styles add semantic rest/hover/pressed/selected/disabled states. Existing buttons own busy/enabled decisions; fixed actions mirror them. Status text, not color alone, explains outcomes. Icon-only navigation has names and tooltips. Per-field server error association and a full Narrator/high-contrast certification remain manual review items; validation rules were not reimplemented in the UI.

### Palette tokens

| Brush | Light | Dark |
| --- | --- | --- |
| SurfaceBrush | #F3F3EF | #1C2426 |
| SurfaceRaisedBrush | #FAFAF7 | #242E30 |
| SurfaceSunkenBrush | #E9ECE7 | #172022 |
| SidebarBrush | #EAEDE7 | #202A2C |
| BorderBrush | #7E8985 | #7E918D |
| BorderSubtleBrush | #D6DDD7 | #3A4B4B |
| TextPrimaryBrush | #24322F | #E6ECE7 |
| TextSecondaryBrush | #52615B | #B6C6BE |
| TextDisabledBrush | #68766F | #93A69D |
| AccentBrush | #236454 | #94C5AE |
| AccentHoverBrush | #1B5546 | #ACD5C2 |
| AccentPressedBrush | #134538 | #7FB59B |
| OnAccentBrush | #FAFAF7 | #18322A |
| SuccessBrush | #286344 | #9DC8A9 |
| SuccessSubtleBrush | #E3EFE5 | #293E31 |
| WarningBrush | #795016 | #DEC18C |
| WarningSubtleBrush | #F3EAD8 | #423B2C |
| DangerBrush | #A13D3D | #E5ACAA |
| DangerSubtleBrush | #F4E5E3 | #482F31 |
| InfoBrush | #355F83 | #ABC8E4 |
| InfoSubtleBrush | #E4ECF3 | #2B3D4B |
| SelectionBrush | #DEEAE2 | #30483E |
| HoverOverlayBrush | #E3E9E2 | #31403F |
| FocusRingBrush | #236454 | #94C5AE |

### Measured contrast

All **96** enabled-content/status/focus/boundary pairs below pass their applicable minimum. These include actual status text on normal surfaces, active navigation, hover/pressed main-action text, placeholders and badge surfaces. Disabled text is exempt; subtle decorative dividers are not treated as essential control boundaries. These resource-value checks do not constitute screen-reader or every-native-popup certification. Reproduce with node tools/UiDesignPreview/contrast.mjs; raw evidence is contrast-applied.json.

| Theme | Foreground | Background | Ratio | Minimum |
| --- | --- | --- | ---: | ---: |
| Light | TextPrimary | Surface | 12.01:1 | 4.5:1 |
| Light | TextPrimary | SurfaceRaised | 12.77:1 | 4.5:1 |
| Light | TextPrimary | SurfaceSunken | 11.20:1 | 4.5:1 |
| Light | TextPrimary | Sidebar | 11.30:1 | 4.5:1 |
| Light | TextPrimary | Selection | 10.80:1 | 4.5:1 |
| Light | TextPrimary | HoverOverlay | 10.82:1 | 4.5:1 |
| Light | TextPrimary | SuccessSubtle | 11.29:1 | 4.5:1 |
| Light | TextPrimary | WarningSubtle | 11.18:1 | 4.5:1 |
| Light | TextPrimary | DangerSubtle | 10.92:1 | 4.5:1 |
| Light | TextPrimary | InfoSubtle | 11.19:1 | 4.5:1 |
| Light | TextSecondary | Surface | 5.86:1 | 4.5:1 |
| Light | TextSecondary | SurfaceRaised | 6.24:1 | 4.5:1 |
| Light | TextSecondary | SurfaceSunken | 5.47:1 | 4.5:1 |
| Light | TextSecondary | Sidebar | 5.52:1 | 4.5:1 |
| Light | TextSecondary | Selection | 5.27:1 | 4.5:1 |
| Light | TextSecondary | HoverOverlay | 5.29:1 | 4.5:1 |
| Light | TextSecondary | SuccessSubtle | 5.51:1 | 4.5:1 |
| Light | TextSecondary | WarningSubtle | 5.46:1 | 4.5:1 |
| Light | TextSecondary | DangerSubtle | 5.33:1 | 4.5:1 |
| Light | TextSecondary | InfoSubtle | 5.46:1 | 4.5:1 |
| Light | Accent | Surface | 6.25:1 | 4.5:1 |
| Light | Accent | SurfaceRaised | 6.64:1 | 4.5:1 |
| Light | Accent | Selection | 5.62:1 | 4.5:1 |
| Light | Accent | HoverOverlay | 5.63:1 | 4.5:1 |
| Light | OnAccent | Accent | 6.64:1 | 4.5:1 |
| Light | OnAccent | AccentHover | 8.25:1 | 4.5:1 |
| Light | OnAccent | AccentPressed | 10.37:1 | 4.5:1 |
| Light | Success | SuccessSubtle | 6.00:1 | 4.5:1 |
| Light | Success | Surface | 6.38:1 | 4.5:1 |
| Light | Success | SurfaceRaised | 6.79:1 | 4.5:1 |
| Light | Success | SurfaceSunken | 5.95:1 | 4.5:1 |
| Light | Warning | WarningSubtle | 5.91:1 | 4.5:1 |
| Light | Warning | Surface | 6.35:1 | 4.5:1 |
| Light | Warning | SurfaceRaised | 6.76:1 | 4.5:1 |
| Light | Warning | SurfaceSunken | 5.93:1 | 4.5:1 |
| Light | Danger | DangerSubtle | 5.28:1 | 4.5:1 |
| Light | Danger | Surface | 5.81:1 | 4.5:1 |
| Light | Danger | SurfaceRaised | 6.18:1 | 4.5:1 |
| Light | Danger | SurfaceSunken | 5.42:1 | 4.5:1 |
| Light | Info | InfoSubtle | 5.65:1 | 4.5:1 |
| Light | Info | Surface | 6.06:1 | 4.5:1 |
| Light | Info | SurfaceRaised | 6.44:1 | 4.5:1 |
| Light | Info | SurfaceSunken | 5.65:1 | 4.5:1 |
| Light | Border | SurfaceRaised | 3.46:1 | 3:1 |
| Light | FocusRing | Surface | 6.25:1 | 3:1 |
| Light | FocusRing | SurfaceRaised | 6.64:1 | 3:1 |
| Light | FocusRing | Sidebar | 5.88:1 | 3:1 |
| Light | FocusRing | Selection | 5.62:1 | 3:1 |
| Dark | TextPrimary | Surface | 13.17:1 | 4.5:1 |
| Dark | TextPrimary | SurfaceRaised | 11.61:1 | 4.5:1 |
| Dark | TextPrimary | SurfaceSunken | 13.83:1 | 4.5:1 |
| Dark | TextPrimary | Sidebar | 12.26:1 | 4.5:1 |
| Dark | TextPrimary | Selection | 8.25:1 | 4.5:1 |
| Dark | TextPrimary | HoverOverlay | 9.05:1 | 4.5:1 |
| Dark | TextPrimary | SuccessSubtle | 9.58:1 | 4.5:1 |
| Dark | TextPrimary | WarningSubtle | 9.25:1 | 4.5:1 |
| Dark | TextPrimary | DangerSubtle | 10.15:1 | 4.5:1 |
| Dark | TextPrimary | InfoSubtle | 9.36:1 | 4.5:1 |
| Dark | TextSecondary | Surface | 8.88:1 | 4.5:1 |
| Dark | TextSecondary | SurfaceRaised | 7.83:1 | 4.5:1 |
| Dark | TextSecondary | SurfaceSunken | 9.33:1 | 4.5:1 |
| Dark | TextSecondary | Sidebar | 8.26:1 | 4.5:1 |
| Dark | TextSecondary | Selection | 5.57:1 | 4.5:1 |
| Dark | TextSecondary | HoverOverlay | 6.10:1 | 4.5:1 |
| Dark | TextSecondary | SuccessSubtle | 6.46:1 | 4.5:1 |
| Dark | TextSecondary | WarningSubtle | 6.24:1 | 4.5:1 |
| Dark | TextSecondary | DangerSubtle | 6.84:1 | 4.5:1 |
| Dark | TextSecondary | InfoSubtle | 6.31:1 | 4.5:1 |
| Dark | Accent | Surface | 8.16:1 | 4.5:1 |
| Dark | Accent | SurfaceRaised | 7.20:1 | 4.5:1 |
| Dark | Accent | Selection | 5.12:1 | 4.5:1 |
| Dark | Accent | HoverOverlay | 5.61:1 | 4.5:1 |
| Dark | OnAccent | Accent | 7.10:1 | 4.5:1 |
| Dark | OnAccent | AccentHover | 8.54:1 | 4.5:1 |
| Dark | OnAccent | AccentPressed | 5.88:1 | 4.5:1 |
| Dark | Success | SuccessSubtle | 6.17:1 | 4.5:1 |
| Dark | Success | Surface | 8.47:1 | 4.5:1 |
| Dark | Success | SurfaceRaised | 7.47:1 | 4.5:1 |
| Dark | Success | SurfaceSunken | 8.90:1 | 4.5:1 |
| Dark | Warning | WarningSubtle | 6.40:1 | 4.5:1 |
| Dark | Warning | Surface | 9.11:1 | 4.5:1 |
| Dark | Warning | SurfaceRaised | 8.03:1 | 4.5:1 |
| Dark | Warning | SurfaceSunken | 9.57:1 | 4.5:1 |
| Dark | Danger | DangerSubtle | 6.26:1 | 4.5:1 |
| Dark | Danger | Surface | 8.13:1 | 4.5:1 |
| Dark | Danger | SurfaceRaised | 7.17:1 | 4.5:1 |
| Dark | Danger | SurfaceSunken | 8.54:1 | 4.5:1 |
| Dark | Info | InfoSubtle | 6.47:1 | 4.5:1 |
| Dark | Info | Surface | 9.11:1 | 4.5:1 |
| Dark | Info | SurfaceRaised | 8.03:1 | 4.5:1 |
| Dark | Info | SurfaceSunken | 9.57:1 | 4.5:1 |
| Dark | Border | SurfaceRaised | 4.19:1 | 3:1 |
| Dark | FocusRing | Surface | 8.16:1 | 3:1 |
| Dark | FocusRing | SurfaceRaised | 7.20:1 | 3:1 |
| Dark | FocusRing | Sidebar | 7.60:1 | 3:1 |
| Dark | FocusRing | Selection | 5.12:1 | 3:1 |

## Screen-by-screen before / after

| Screens | Before | Applied B result |
| --- | --- | --- |
| Login | Default styling, technical localhost caption, no global display options | Calm card, Arabic font, clear labels/action, useful support wording, pre-login display options |
| Home | Basic welcome/API-status paragraph | Factory workspace with permission-aware shortcuts to the same modules; no fabricated KPIs |
| Master data: 4 tabs | Side-by-side label/input rows and default typography | Top labels, adaptive two/single-column forms, themed cards and fixed original save actions |
| Inventory / receipts / search / shortages | Mixed text output, raw status colors and ad hoc tables | Unified cards/search/feedback, themed shortage/catalog tables, retained expansion/search behavior and fixed receipt action |
| Orders: create/view + linked job/PDF | Repeated constants and long scroll forms | Shared hierarchy/cards, labeled searchable selectors, persistent order save/status, unchanged parent/job/file workflow |
| Production: 6 tabs + 4 stage tabs | Duplicated card/feedback styles; mixed colors | Token-based material/wage/QC/cost/history controls, readable stage sections, primary/danger states and existing workflow retained |
| Sales/finance: 11 default/advanced tabs | Ad hoc forms/tables, black or unthemed expander headers, mixed status colors | Shared forms, full-width themed expanders, virtualized long tables, unchanged default 3-tab/advanced toggle and exact previews |
| Monthly reporting / source drill-down | Dense native rows/cards and inconsistent detail windows | Shared type, surface/row/heading styles and dialog viewport helpers; same source totals, search/paging/export and collapsed detail sections |
| Administration: 5 tabs | Default users/roles/settings/audit/system presentation | Consistent labeled forms, feedback, themed list/audit controls and original confirmations/permissions |
| Quick item, finished-product, own-password and monthly detail windows | Default dialog presentation | Shared fonts/theme, scroll viewport and Esc; original save/validation/session cleanup retained |
| PDF/CSV outputs | Existing document layout/content | No export-content redesign; finance smoke still checks Arabic PDF generation |

The real-control renderer covers **35 main views/tabs × 2 themes × 2 density modes × 3 widths = 420 captures**, at 800×600, 1280×800 and 1920×1080. It also captures the two quick master-item dialog types in 16 theme/density/height combinations. Contact sheets and the standalone gallery are generated under .preview/application. These show actual production controls and empty data states, not HTML mock ERP screens. No session is restored or API navigation invoked. Populated financial, order, production and administration behavior is covered separately by the existing smoke fixtures.

NuGet DNS was unavailable and Avalonia.Headless was uncached, so the documented fallback is the installed desktop Skia renderer, with offscreen/non-activating/taskbar-hidden helper windows. The preview build excludes native debug symbols and targets Windows x64 to avoid duplicating hundreds of megabytes. No production build settings or backend code were changed for that workaround. The self-contained gallery requires no localhost access.

## DECISIONS NEEDED FROM OWNER

Design B is **selected and implemented**. No approval is needed for the completed visual work.

| Future proposal | Why / impact | Risk | Recommendation |
| --- | --- | --- | --- |
| Separate Purchasing/Reports/Settings sidebar destinations | Would change where users find current receipts/finance reports/settings | Navigation discoverability changes | Keep current destinations; require a separate owner decision before regrouping |
| Operational KPI/alert dashboard | Existing home has no authorized bound aggregates | Fabricated counts or new aggregation contracts | Keep the honest workspace/shortcuts; agree data sources in a separate feature task |

## Backend-dependent suggestions

Cross-module entity search, real notifications, new KPI/overdue aggregates, bulk posting/undo, new workflow states and server validation changes are future features. None was implemented. Ctrl+K searches navigation only. Charts were not fabricated where no existing chart/data workflow existed.

## Quality gate / honest readiness

| Gate | Result |
| --- | --- |
| Desktop build | PASS: 0 errors; 6 existing warnings (2 CS9057 analyzer/compiler, 4 CA1416 Windows session-protection). No new-code warnings; 17 obsolete Watermark warnings removed by using PlaceholderText. |
| Main-view theme/density/responsive matrix | PASS: 420 real-control captures, plus contact-sheet/targeted visual review; 35 existing views/tabs in both themes and densities at all 3 sizes |
| Contrast | PASS: all 96 recorded token pairs |
| Preferences | PASS: separate UI JSON round-trip, corrupt-file fallback to System, live density update; startup restore occurs before window creation. Real user preference files were not rewritten by verification. |
| Fixed actions / navigation | PASS: original save guard mirrors disable/re-enable; hidden admin destination excluded; Ctrl+K and Esc handlers work; collapsed quick-search icon retains its name; required sign-in automation metadata is exposed |
| Large table | PASS: 10,000 rows, 15 realized containers in final Compact check, final row reachable; null recycling fixed and checked |
| Existing .NET smoke programs | PASS: all 5 freshly compiled smoke programs against the updated desktop assembly (orders, production, finance/PDF, administration, SQLite outbox) |
| Node/API regression | 203 pass; 6 explicit database suites skip without test URLs; 1 route test blocked by localhost socket EACCES. This is not an all-green connected acceptance result. |
| Backend scope | PASS: 59 baseline backend/database files unchanged; HTTP request construction and desktop DTO record declarations unchanged. Sessions/outbox/API configuration/PDF code excluded. |
| Keyboard / a11y | Names/label associations/focus styles and shortcuts implemented; full keyboard traversal, Narrator, high-contrast and real OS text/DPI scaling still need manual acceptance |
| Performance | Table virtualization verified. No cold-start before/after benchmark or real-device scroll-FPS certification was performed. |
| Git commits | BLOCKED: repository denies creating .git/index.lock. Work is saved but uncommitted; unrelated changes were not staged. |
| Demo visual readiness | **READY for local visual review of Design B. Not a certification of connected business acceptance or complete accessibility compliance.** |

## Handoff / remaining acceptance

Use the updated README and HANDOFF_UI_UX_REDESIGN.md. Preserve the frontend-only boundary and original action/data contracts. Review the gallery, then perform a connected factory walkthrough with representative populated records, screen reader/keyboard/high-contrast and OS scaling checks. No additional business features or navigation regrouping should be inferred from this visual redesign. Commit the isolated UI changes when repository write access is available; never stage the entire pre-existing working tree indiscriminately.
