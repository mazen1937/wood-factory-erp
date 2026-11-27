# UI redesign handoff — 2026-11-27

**Design B / Quiet Timber is applied.** It is ready for local visual review; connected business acceptance and full manual accessibility certification remain open. The owner selected B in chat; no design-choice approval remains pending.

Read [UI audit and quality gate](docs/UI_UX_REDESIGN.md) for the original audit, current architecture, full palette/96 contrast checks, coverage, future owner decisions and limitations. README documents how to switch themes/density and add themed components. The standalone actual-control gallery is `.preview/application/quiet-timber-gallery.html`.

Implemented:

- Semantic Light/Dark resources; System mode; embedded licensed Noto Sans Arabic; shared type/spacing/radius and original vector icons.
- UI-only persisted display preferences, applied before first window; Comfortable/Compact padding and row metrics; reduced motion.
- Adaptive right sidebar, current-destination state, tooltips/names, Ctrl+K navigation and existing-search focus with Ctrl+F.
- Fixed save/status bars for unambiguous existing forms; original enabled guards and handlers; Ctrl+S.
- Home shortcuts, adaptive top-labeled master-data forms, shared order/job/production/inventory/sales/finance/admin cards and feedback.
- Read-only themed tables with fixed headers, numeric alignment and virtualization above 100 rows; existing row strings/order/search/paging/totals preserved.
- Full-width themed expanders, readable placeholders, focus/disabled/action states, inline status/live regions and notifications through existing feedback.
- Shared bounded dialog scroll regions and Esc close; original fields/confirmations retained.

Verification:

- Desktop build passes: 0 errors, 6 warnings in unchanged tooling/Windows session code (2 CS9057 and 4 CA1416). Seventeen obsolete Watermark warnings were removed.
- All five freshly compiled .NET smoke programs pass against the updated desktop assembly: orders, production, finance/Arabic PDF, administration and durable SQLite outbox.
- 35 main views/tabs × Light/Dark × Comfortable/Compact × 800/1280/1920 = 420 actual-control captures. Two quick master-item dialog types also have 16 theme/density/height captures. No real session or API navigation is used by the renderer.
- All 96 contrast pairs pass. Preferences round-trip and corrupt-file fallback pass; density updates existing controls; fixed saves mirror original guards; hidden admin navigation stays hidden.
- A 10,000-row table realizes 15 containers in the final Compact check and reaches its final row. Null container recycling was fixed and verified.
- Full Node suite: 203 pass, six opt-in database suites skipped, one existing route test blocked by localhost socket EACCES. Do not call this connected acceptance all-green.
- Scope check: 59 baseline backend/database files unchanged. HTTP request construction and desktop DTO declarations remain unchanged. Session/outbox/API-configuration/PDF implementations were not redesigned.

Future developers must keep all business calculations, validation, API contracts, models, permissions, queue/retry behavior and workflow steps intact. Use semantic DynamicResource bindings and shared components; keep exactly one base theme. New top-level navigation groups and operational KPI/alert data are separate owner decisions, not implicit parts of this visual work. Do not fabricate dashboard counts or introduce backend changes to support a mockup.

Follow-up shell polish: collapsed navigation uses centered direct icons, with the menu toggle aligned over the right rail. Native scroll indicators use a three-DIP line, inset from content, hidden at idle and shown until 900 ms after the last scroll; dragging keeps them visible. `--shell-polish` in UiDesignPreview checks actual icon/button/rail geometry, right-edge toggle placement, scroll-triggered visibility and native timer expiry in eight theme/density/width combinations. Captures and results are in `.preview/shell-polish` and `.preview/shell-review-results.log`. The desktop was built into `.preview/polish-build` without closing the user's running application; restart/rebuild the normal app to load these changes.

Remaining acceptance: connected walkthrough with populated factory records; full keyboard traversal/Narrator/high-contrast/OS text/DPI scaling; real-device startup/scroll profiling; manual review of every popup and long-content edge case. Native templates were refined against Avalonia 12.1.4; revisit selector part names deliberately on framework upgrades.

Environment and commit limitation: NuGet DNS was unavailable, so the review tool uses cached desktop Skia instead of Headless and excludes its native debug symbols to conserve disk. Repository staging is denied because `.git/index.lock` cannot be created. **Changes are saved but uncommitted.** No attempt was made to alter permissions, force-push or stage the substantial unrelated work already present. Commit only reviewed UI hunks/files when Git write access is available.
