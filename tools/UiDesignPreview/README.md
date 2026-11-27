# Avalonia UI review tools

Design B is now applied to production presentation resources. This Windows x64 tool supports the historical three-direction comparison and the current real-application review. It uses Avalonia 12.1.4 / .NET 8 and cached desktop Skia because Avalonia.Headless could not be restored offline.

## Current application review

Build the desktop first: this tool intentionally references its built assembly. Run from the repository root:

```powershell
dotnet build apps/desktop/WoodFactoryErp.Desktop
dotnet build tools/UiDesignPreview
dotnet run --project tools/UiDesignPreview --no-build -- --application .preview/application
node tools/UiDesignPreview/contrast.mjs
node tools/UiDesignPreview/application-gallery.mjs
```

Open `.preview/application/quiet-timber-gallery.html` directly. It is self-contained and does not need a server. The review captures 35 real views/tabs in Light/Dark and Comfortable/Compact at 800×600, 1280×800 and 1920×1080 (420 images). Two quick-item dialog types also have 16 theme/density/height captures. The matrix manifest, contact sheets and result JSON remain under `.preview/application`.

The renderer initializes actual app resources and builds MainWindow without restoring a session. It constructs current panels directly rather than invoking API navigation. Its preference round-trip uses a temporary fixture file, never a real user's saved preferences. It checks runtime density, original save guards, hidden navigation, and 10,000-row virtualization including the final row and null recycling. The isolated checkbox that exposes advanced finance tabs is enabled for coverage; production default visibility is unchanged.

Use `--checks-only` after the output directory to rerun the focused checks without replacing the image manifest. Static captures do not certify clicking, screen-reader output, real OS scaling/high contrast or motion. Connected populated-data acceptance and real-device performance profiling remain separate. Exact resource-pair contrast evidence is `contrast-applied.json` (96 pairs); this is not a claim that every native popup state has been manually certified.

## Historical direction comparison

The owner already selected B. To reproduce the earlier isolated comparison:

```powershell
node tools/UiDesignPreview/generate.mjs
dotnet run --project tools/UiDesignPreview -- .preview/output
node tools/UiDesignPreview/serve.mjs
```

The generator initializes missing foundation files but does not overwrite the applied design system. Historical variant AXAML lives under `Variants`. `serve.mjs --export-only` exports `.preview/output/design-gallery.html` without starting a listener. Otherwise the gallery binds to loopback port 8765; stop it after reviewing. This gallery is not the implemented application review above.

## Environment notes

Helper windows are offscreen, non-activating and taskbar-hidden; screenshots use RenderTargetBitmap with the real Skia output. Native debug symbols are excluded from this tool's build to conserve disk. NuGet vulnerability lookup is disabled only for this offline helper, not the business app. No framework/library upgrade or backend build-setting change was introduced. The font is embedded Noto Sans Arabic under SIL OFL 1.1; see the asset README/license. Original geometric icon paths have no external package dependency.

Generated files in `.preview/` are ignored by Git; source AXAML/tools and the actual presentation changes remain reproducible. The current environment denies creating `.git/index.lock`, so saving source files does not mean they have been committed.
