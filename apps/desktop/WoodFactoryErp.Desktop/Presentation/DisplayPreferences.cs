using System.Runtime.InteropServices;
using System.Text.Json;
using Avalonia;
using Avalonia.Styling;

namespace WoodFactoryErp.Desktop;

/// <summary>Device-local display settings, entirely separate from business settings and sessions.</summary>
internal sealed record DisplayOptions(string Theme = "System", string Density = "Comfortable", bool ReduceMotion = false, bool SidebarCollapsed = false);

internal static class DisplayPreferences
{
    internal static readonly string FilePath = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WoodFactoryErp", "ui-preferences.json");
    internal static DisplayOptions Current { get; private set; } = new();
    internal static string? SaveError { get; private set; }
    internal static event Action? Changed;
    internal static bool ReducedMotion => Current.ReduceMotion || SystemReducesMotion();

    internal static DisplayOptions Read(string path)
    {
        try
        {
            var options = JsonSerializer.Deserialize<DisplayOptions>(File.ReadAllText(path));
            return options is null ? new() : options with
            {
                Theme = options.Theme is "Light" or "Dark" ? options.Theme : "System",
                Density = options.Density == "Compact" ? "Compact" : "Comfortable"
            };
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException or NotSupportedException) { return new(); }
    }

    internal static void Initialize(Application app)
    {
        Current = Read(FilePath);
        Apply(app);
    }

    internal static void Update(DisplayOptions options)
    {
        Current = options;
        if (Application.Current is { } app) Apply(app);
        SaveError = null;
        try
        {
            Write(FilePath, Current);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or NotSupportedException)
        {
            SaveError = "تعذر حفظ خيارات العرض. سيُستخدم الاختيار الحالي حتى إغلاق البرنامج.";
        }
        Changed?.Invoke();
    }

    internal static void Write(string path, DisplayOptions options)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        var temporary = path + ".tmp";
        File.WriteAllText(temporary, JsonSerializer.Serialize(options));
        File.Move(temporary, path, true);
    }

    internal static void Apply(Application app)
    {
        // Theme changes are immediate. Existing hover transitions must not interpolate theme palettes.
        app.Resources["MotionDuration"] = TimeSpan.Zero;
        app.RequestedThemeVariant = Current.Theme switch { "Light" => ThemeVariant.Light, "Dark" => ThemeVariant.Dark, _ => ThemeVariant.Default };
        var compact = Current.Density == "Compact";
        // Values belong to the central token dictionary, never a business database.
        CopyToken(app, "ControlHeight", compact ? "ControlHeightCompact" : "ControlHeightComfortable");
        CopyToken(app, "RowHeight", compact ? "ControlHeightCompact" : "ControlHeightComfortable");
        CopyToken(app, "CardPadding", compact ? "InsetMd" : "InsetLg");
        CopyToken(app, "SectionGap", compact ? "SpaceSm" : "SpaceMd");
        CopyToken(app, "InsetInput", compact ? "InputPaddingCompact" : "InputPaddingComfortable");
        CopyToken(app, "InsetButton", compact ? "ButtonPaddingCompact" : "ButtonPaddingComfortable");
        CopyToken(app, "TableCellInset", compact ? "CellInsetCompact" : "CellInsetComfortable");
        CopyToken(app, "ListItemInset", compact ? "CellInsetCompact" : "CellInsetComfortable");
        app.Resources["MotionDuration"] = ReducedMotion ? TimeSpan.Zero : TimeSpan.FromMilliseconds(150);
    }

    private static void CopyToken(Application app, string target, string source)
    {
        if (app.TryGetResource(source, app.ActualThemeVariant, out var value)) app.Resources[target] = value!;
    }

    private static bool SystemReducesMotion()
    {
        if (!OperatingSystem.IsWindows()) return false;
        return SystemParametersInfo(0x1042, 0, out var animate, 0) && !animate;
    }

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SystemParametersInfo(uint action, uint parameter, [MarshalAs(UnmanagedType.Bool)] out bool value, uint flags);
}
