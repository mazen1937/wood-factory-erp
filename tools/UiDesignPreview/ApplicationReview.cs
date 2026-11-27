using System.Collections;
using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Automation;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.LogicalTree;
using Avalonia.Media.Imaging;
using Avalonia.Styling;
using Avalonia.Threading;
using Avalonia.VisualTree;
using WoodFactoryErp.Desktop;
using SkiaSharp;

namespace UiDesignPreview;

/// <summary>Renders the actual production control tree without restoring a session or invoking API navigation.</summary>
internal static class ApplicationReview
{
    private const BindingFlags Flags = BindingFlags.Instance | BindingFlags.NonPublic;
    internal static void Run(string[] args)
    {
        AppBuilder.Configure<App>().UsePlatformDetect().SetupWithoutStarting();
        var app = Application.Current!;
        var output = Path.GetFullPath(args.FirstOrDefault() ?? ".preview/application");
        Directory.CreateDirectory(output);
        var window = (MainWindow)Activator.CreateInstance(typeof(MainWindow), Flags, null, new object[] { false }, null)!;
        object Field(string name) => typeof(MainWindow).GetField(name, Flags)!.GetValue(window)!;
        object? Call(string name, params object?[] parameters) => typeof(MainWindow).GetMethod(name, Flags)!.Invoke(window, parameters);
        Call("BuildProductionExecution"); Call("BuildFinance"); Call("BuildAdministration");
        window.WindowDecorations = WindowDecorations.None;
        window.ShowInTaskbar = false; window.ShowActivated = false; window.Position = new PixelPoint(-30000, -30000);
        window.Width = 1280; window.Height = 800; window.Show(); window.Position = new PixelPoint(-30000, -30000);
        var pages = new[] { "HomePanel", "MasterDataPanel", "InventoryPanel", "OrdersPanel", "executionPanel", "financePanel", "administrationPanel" }.ToDictionary(n => n, n => (ScrollViewer)Field(n));
        var scenes = new List<(string Name, Action Select)>();
        var titles = new Dictionary<string, string> { ["login"] = "تسجيل الدخول", ["home"] = "الرئيسية", ["inventory"] = "المخزون" };
        void Select(string page)
        {
            ((Border)Field("LoginPanel")).IsVisible = page == "login";
            ((Border)Field("WelcomePanel")).IsVisible = page != "login";
            foreach (var item in pages) { item.Value.IsVisible = item.Key == page; item.Value.Offset = default; }
        }
        scenes.Add(("login", () => Select("login")));
        scenes.Add(("home", () => Select("HomePanel")));
        scenes.Add(("inventory", () => Select("InventoryPanel")));
        void AddTabs(string page, TabControl tabs, string prefix)
        {
            for (var i = 0; i < tabs.ItemCount; i++)
            {
                var index = i;
                titles[$"{prefix}-{i + 1}"] = $"{prefix}: {((TabItem)tabs.Items[i]!).Header}";
                scenes.Add(($"{prefix}-{i + 1}", () => { Select(page); tabs.SelectedIndex = index; }));
            }
        }
        AddTabs("MasterDataPanel", window.FindControl<TabControl>("MasterDataTabs")!, "master");
        AddTabs("OrdersPanel", (TabControl)Field("orderWorkspaceTabs"), "orders");
        var production = ((StackPanel)Field("executionRoot")).Children.OfType<TabControl>().First();
        AddTabs("executionPanel", production, "production");
        var progress = (Control)((IEnumerable<TabItem>)production.ItemsSource!).First().Content!;
        var stages = progress.GetLogicalDescendants().OfType<TabControl>().First();
        for (var i = 0; i < stages.ItemCount; i++)
        {
            var index = i;
            titles[$"production-stage-{i + 1}"] = $"الإنتاج: {((TabItem)stages.Items[i]!).Header}";
            scenes.Add(($"production-stage-{i + 1}", () => { Select("executionPanel"); production.SelectedIndex = 0; stages.SelectedIndex = index; }));
        }
        ((CheckBox)Field("sellingAdvanced")).IsChecked = true;
        AddTabs("financePanel", (TabControl)Field("sellingTabs"), "finance");
        var admin = ((StackPanel)Field("adminRoot")).Children.OfType<TabControl>().Single();
        AddTabs("administrationPanel", admin, "administration");

        var evidence = new List<object>();
        var preferences = typeof(App).Assembly.GetType("WoodFactoryErp.Desktop.DisplayPreferences")!;
        var optionsType = typeof(App).Assembly.GetType("WoodFactoryErp.Desktop.DisplayOptions")!;
        var current = preferences.GetProperty("Current", BindingFlags.Static | BindingFlags.NonPublic)!;
        var apply = preferences.GetMethod("Apply", BindingFlags.Static | BindingFlags.NonPublic)!;
        var stopwatch = Stopwatch.StartNew();
        foreach (var theme in args.Contains("--checks-only") ? Array.Empty<string>() : new[] { "Light", "Dark" })
        foreach (var density in new[] { "Comfortable", "Compact" })
        {
            var options = Activator.CreateInstance(optionsType, new object[] { theme, density, true, false });
            current.SetValue(null, options); apply.Invoke(null, new[] { app }); Call("DisplayOptionsChanged");
            foreach (var width in new[] { 800, 1280, 1920 })
            {
                var height = width == 800 ? 600 : width == 1920 ? 1080 : 800;
                window.Width = width; window.Height = height;
                foreach (var scene in scenes)
                {
                    scene.Select(); Settle(window, width, height);
                    var page = pages.Values.FirstOrDefault(p => p.IsVisible);
                    var tabs = page?.GetVisualDescendants().OfType<TabControl>().Where(t => t.IsEffectivelyVisible).ToList();
                    var anchor = scene.Name.StartsWith("production-stage", StringComparison.Ordinal) ? tabs?.LastOrDefault() : tabs?.FirstOrDefault();
                    if (anchor is not null && page is not null && anchor.TranslatePoint(default, page) is { } position)
                    {
                        page.Offset = new Vector(0, Math.Max(0, page.Offset.Y + position.Y));
                        Settle(window, width, height);
                    }
                    var file = $"{scene.Name}/{width}-{theme.ToLowerInvariant()}-{density.ToLowerInvariant()}.png";
                    Capture(window, Path.Combine(output, file), width, height);
                    evidence.Add(new { screen = scene.Name, title = titles.GetValueOrDefault(scene.Name, scene.Name), width, height, theme, density, file });
                }
                Console.WriteLine($"Rendered {scenes.Count} actual screens: {theme} / {density} / {width}px");
            }
        }
        var dialogs = new List<object>();
        if (!args.Contains("--checks-only"))
        {
            foreach (var theme in new[] { "Light", "Dark" }) foreach (var density in new[] { "Comfortable", "Compact" })
            foreach (var height in new[] { 600, 800 }) foreach (var accessory in new[] { false, true })
            {
                current.SetValue(null, Activator.CreateInstance(optionsType, new object[] { theme, density, true, false }));
                apply.Invoke(null, new[] { app }); Settle(window, 800, height);
                var dialog = (Window)Call("BuildOrderItemDialog", accessory)!;
                dialog.ShowActivated = false; dialog.ShowInTaskbar = false; dialog.WindowDecorations = WindowDecorations.None;
                dialog.WindowStartupLocation = WindowStartupLocation.Manual; dialog.Position = new PixelPoint(-30000, -30000); dialog.Show(); dialog.Position = new PixelPoint(-30000, -30000);
                Settle(dialog, 540, height);
                var file = $"dialogs/{(accessory ? "accessory" : "material")}-{height}-{theme.ToLowerInvariant()}-{density.ToLowerInvariant()}.png";
                Capture(dialog, Path.Combine(output, file), 540, height); dialog.Close();
                dialogs.Add(new { file, theme, density, parentHeight = height });
            }
            File.WriteAllText(Path.Combine(output, "dialogs.json"), JsonSerializer.Serialize(dialogs, new JsonSerializerOptions { WriteIndented = true }));
        }
        current.SetValue(null, Activator.CreateInstance(optionsType, new object[] { "Dark", "Compact", true, false }));
        apply.Invoke(null, new[] { app }); Call("DisplayOptionsChanged"); Settle(window, 1280, 800);
        if (evidence.Count > 0) File.WriteAllText(Path.Combine(output, "screens.json"), JsonSerializer.Serialize(evidence, new JsonSerializerOptions { WriteIndented = true }));
        // Meaningful presentation checks on the actual control tree, without persisting real user settings.
        void Check(bool condition, string message) { if (!condition) throw new InvalidOperationException(message); Console.WriteLine("PASS: " + message); }
        var fixturePath = Path.Combine(output, "display-preferences-test.json");
        var read = preferences.GetMethod("Read", BindingFlags.Static | BindingFlags.NonPublic)!;
        preferences.GetMethod("Write", BindingFlags.Static | BindingFlags.NonPublic)!.Invoke(null, new object[] { fixturePath, current.GetValue(null)! });
        Check(Equals(read.Invoke(null, new object[] { fixturePath }), current.GetValue(null)), "Display preferences round-trip through a separate UI JSON file");
        File.WriteAllText(fixturePath, "{broken json");
        var fallback = read.Invoke(null, new object[] { fixturePath })!;
        Check((string)optionsType.GetProperty("Theme")!.GetValue(fallback)! == "System", "Invalid preference files fall back to System without blocking startup");
        File.Delete(fixturePath);
        var username = (TextBox)Field("UsernameTextBox");
        Check(Math.Abs(username.MinHeight - 32) < .1, "Compact density updates existing controls without rebuilding the window");
        Select("OrdersPanel"); ((TabControl)Field("orderWorkspaceTabs")).SelectedIndex = 0; Settle(window, 1280, 800);
        var save = (Button)Field("CreateOrderButton"); var sticky = (Button)Field("uiSaveButton");
        save.IsEnabled = false; Dispatcher.UIThread.RunJobs(); Check(!sticky.IsEnabled, "Sticky save mirrors the original command guard");
        save.IsEnabled = true; Dispatcher.UIThread.RunJobs(); Check(sticky.IsEnabled, "Sticky save follows the original action when re-enabled");
        var adminButton = (Button)Field("AdminButton"); adminButton.IsVisible = false;
        Call("OpenNavigationPalette"); ((TextBox)Field("uiSearch")).Text = "admin"; Dispatcher.UIThread.RunJobs();
        Check(((ListBox)Field("uiResults")).ItemCount == 0, "Quick navigation does not expose a hidden administration destination");
        Call("CloseNavigationPalette"); adminButton.IsVisible = true;
        Check(!((Border)Field("uiPalette")).IsVisible, "Quick navigation closes without changing the active workflow");
        Check(!string.IsNullOrWhiteSpace(AutomationProperties.GetName((Button)Field("uiSearchButton"))), "Collapsed icon-only quick navigation retains its accessible name");
        Check(AutomationProperties.GetIsRequiredForForm(username), "Required sign-in fields expose their existing requirement to automation");
        window.RaiseEvent(new KeyEventArgs { RoutedEvent = InputElement.KeyDownEvent, Key = Key.K, KeyModifiers = KeyModifiers.Control });
        Check(((Border)Field("uiPalette")).IsVisible, "Ctrl+K opens quick navigation through the window keyboard handler");
        window.RaiseEvent(new KeyEventArgs { RoutedEvent = InputElement.KeyDownEvent, Key = Key.Escape });
        Check(!((Border)Field("uiPalette")).IsVisible, "Esc closes quick navigation through the window keyboard handler");

        var tableType = typeof(App).Assembly.GetType("WoodFactoryErp.Desktop.UiTable")!;
        var rows = Enumerable.Range(0, 10000).Select(i => new[] { "UI-TEST-" + i, i.ToString() }).ToArray();
        var table = (Control)tableType.GetMethod("Create", BindingFlags.Static | BindingFlags.NonPublic)!.Invoke(null, new object[] { new[] { "Reference", "Quantity" }, rows })!;
        Select("HomePanel"); var originalHome = pages["HomePanel"].Content; pages["HomePanel"].Content = table; Settle(window, 1280, 800);
        var list = table.GetLogicalDescendants().OfType<ListBox>().Single();
        var realized = list.GetVisualDescendants().OfType<ListBoxItem>().Count();
        Check(realized > 0 && realized < 200, $"10,000-row table virtualizes containers ({realized} realized)");
        list.ScrollIntoView(rows[^1]); Settle(window, 1280, 800);
        Check(list.ContainerFromIndex(9999) is not null, "Virtualized table can reach the final existing row");
        pages["HomePanel"].Content = originalHome;
        window.Close(); stopwatch.Stop();
        if (evidence.Count > 0)
        {
            File.WriteAllText(Path.Combine(output, "screens.json"), JsonSerializer.Serialize(evidence, new JsonSerializerOptions { WriteIndented = true }));
            MakeContactSheets(output, scenes.Select(s => s.Name).ToList());
        }
        File.WriteAllText(Path.Combine(output, evidence.Count > 0 ? "review-results.json" : "checks-results.json"), JsonSerializer.Serialize(new { renders = evidence.Count, seconds = stopwatch.Elapsed.TotalSeconds, virtualizedRows = rows.Length, realized, actualProductionControls = true, restoredSession = false, invokedApiNavigation = false }, new JsonSerializerOptions { WriteIndented = true }));
        Console.WriteLine($"Rendered {evidence.Count} actual application states in {stopwatch.Elapsed.TotalSeconds:F1}s.");
    }

    private static void Settle(Window window, int width, int height)
    {
        window.Width = width; window.Height = height;
        window.UpdateLayout(); Dispatcher.UIThread.RunJobs();
        ((Control)window.Content!).Measure(new Size(width, height));
        ((Control)window.Content!).Arrange(new Rect(0, 0, width, height));
        window.UpdateLayout(); Dispatcher.UIThread.RunJobs();
    }

    private static void Capture(Window window, string file, int width, int height)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(file)!);
        using var image = new RenderTargetBitmap(new PixelSize(width, height), new Vector(96, 96));
        image.Render(window); image.Save(file, new PngBitmapEncoderOptions());
    }

    private static void MakeContactSheets(string output, IReadOnlyList<string> names)
    {
        foreach (var theme in new[] { "light", "dark" }) foreach (var density in new[] { "comfortable", "compact" })
        {
            using var bitmap = new SKBitmap(1280, ((names.Count + 4) / 5) * 184);
            using var canvas = new SKCanvas(bitmap); canvas.Clear(SKColors.White);
            using var paint = new SKPaint { Color = SKColors.Black, IsAntialias = true };
            using var font = new SKFont(SKTypeface.Default, 13);
            for (var i = 0; i < names.Count; i++)
            {
                var x = i % 5 * 256; var y = i / 5 * 184;
                using var source = SKBitmap.Decode(Path.Combine(output, names[i], $"1280-{theme}-{density}.png"));
                canvas.DrawText(names[i], x + 4, y + 16, font, paint);
                canvas.DrawBitmap(source, new SKRect(x, y + 20, x + 256, y + 180));
            }
            using var image = SKImage.FromBitmap(bitmap); using var data = image.Encode(SKEncodedImageFormat.Png, 100);
            using var stream = File.Create(Path.Combine(output, $"contact-{theme}-{density}.png")); data.SaveTo(stream);
        }
    }
}
