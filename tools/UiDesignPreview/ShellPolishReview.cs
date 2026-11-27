using System.Reflection;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.LogicalTree;
using Avalonia.Media.Imaging;
using Avalonia.Threading;
using Avalonia.VisualTree;
using WoodFactoryErp.Desktop;

namespace UiDesignPreview;

internal static class ShellPolishReview
{
    internal static void Run()
    {
        AppBuilder.Configure<App>().UsePlatformDetect().SetupWithoutStarting();
        const BindingFlags flags = BindingFlags.Instance | BindingFlags.NonPublic;
        var app = Application.Current!;
        var window = (MainWindow)Activator.CreateInstance(typeof(MainWindow), flags, null, new object[] { false }, null)!;
        object Field(string name) => typeof(MainWindow).GetField(name, flags)!.GetValue(window)!;
        ((Border)Field("LoginPanel")).IsVisible = false;
        ((Border)Field("WelcomePanel")).IsVisible = true;
        var home = (ScrollViewer)Field("HomePanel"); home.IsVisible = true;
        var sidebar = (Border)Field("uiSidebar");
        var prefs = typeof(App).Assembly.GetType("WoodFactoryErp.Desktop.DisplayPreferences")!;
        var options = typeof(App).Assembly.GetType("WoodFactoryErp.Desktop.DisplayOptions")!;
        window.WindowDecorations = WindowDecorations.None;
        window.ShowInTaskbar = false; window.ShowActivated = false; window.Position = new PixelPoint(-30000, -30000);
        window.Show(); window.Position = new PixelPoint(-30000, -30000);
        Directory.CreateDirectory(".preview/shell-polish");
        void Check(bool condition, string message) { if (!condition) throw new InvalidOperationException(message); Console.WriteLine("PASS: " + message); }
        void Settle(int width, int height)
        {
            window.Width = width; window.Height = height; window.UpdateLayout(); Dispatcher.UIThread.RunJobs();
            ((Control)window.Content!).Measure(new Size(width, height));
            ((Control)window.Content!).Arrange(new Rect(0, 0, width, height));
            window.UpdateLayout(); Dispatcher.UIThread.RunJobs();
        }
        foreach (var theme in new[] { "Light", "Dark" })
        foreach (var density in new[] { "Comfortable", "Compact" })
        foreach (var width in new[] { 800, 1280 })
        {
            prefs.GetProperty("Current", BindingFlags.Static | BindingFlags.NonPublic)!.SetValue(null, Activator.CreateInstance(options, new object[] { theme, density, true, true }));
            prefs.GetMethod("Apply", BindingFlags.Static | BindingFlags.NonPublic)!.Invoke(null, new[] { app });
            typeof(MainWindow).GetMethod("DisplayOptionsChanged", flags)!.Invoke(window, null);
            Settle(width, 600);
            var buttons = sidebar.GetLogicalDescendants().OfType<Button>().Where(b => b.Content is PathIcon).ToList();
            Check(buttons.Count == 9, $"All nine collapsed navigation icons use a direct icon: {theme}/{density}/{width}");
            foreach (var button in buttons)
            {
                var icon = (PathIcon)button.Content!;
                var center = icon.TranslatePoint(new Point(icon.Bounds.Width / 2, icon.Bounds.Height / 2), button)!.Value;
                Check(Math.Abs(center.X - button.Bounds.Width / 2) < 1 && Math.Abs(center.Y - button.Bounds.Height / 2) < 1, "Icon centered in its navigation button");
                var railCenter = button.TranslatePoint(new Point(button.Bounds.Width / 2, 0), sidebar)!.Value.X;
                Check(Math.Abs(railCenter - sidebar.Bounds.Width / 2) < 1, "Navigation button centered in the sidebar");
            }
            var toggle = window.GetLogicalDescendants().OfType<Button>().Single(b => b.Name == "SidebarToggle");
            var toggleX = toggle.TranslatePoint(new Point(toggle.Bounds.Width / 2, 0), window)!.Value.X;
            var sidebarX = sidebar.TranslatePoint(default, window)!.Value.X;
            Check(toggleX > sidebarX && toggleX < sidebarX + sidebar.Bounds.Width, "Menu toggle sits above the right sidebar");
            home.Offset = default; Settle(width, 600);
            PumpIdle();
            var bar = home.GetVisualDescendants().OfType<ScrollBar>().First(b => b.Orientation == Avalonia.Layout.Orientation.Vertical);
            Check(bar.Opacity == 0 && !bar.IsHitTestVisible, "Scrollbar hidden while idle");
            Check(home.Extent.Height > home.Viewport.Height, "Review page has scrollable content");
            home.Offset = new Vector(0, 50); Settle(width, 600);
            Check(home.Classes.Contains("scrolling") && bar.Opacity == 1 && bar.IsHitTestVisible, "Scrollbar appears when content scrolls");
            var thumb = bar.GetVisualDescendants().OfType<Thumb>().First();
            var line = thumb.GetVisualDescendants().OfType<Border>().First();
            Console.WriteLine($"Scrollbar geometry: bar={bar.Bounds}; thumb={thumb.Bounds}; line={line.Bounds}; line.Width={line.Width}");
            Check(line.Width == 3 && Math.Abs(line.Bounds.Width - 3) <= 1 / window.RenderScaling, "Scrollbar thumb is a slim three-DIP line with native pixel rounding");
            using (var image = new RenderTargetBitmap(new PixelSize(width, 600), new Vector(96, 96)))
            { image.Render(window); image.Save($".preview/shell-polish/{theme}-{density}-{width}.png", new PngBitmapEncoderOptions()); }
            PumpIdle();
            Check(!home.Classes.Contains("scrolling") && bar.Opacity == 0, "Scrollbar hides again after scrolling stops");
        }
        window.Close();
    }

    private static void PumpIdle()
    {
        // Native timers need the platform event loop, not just queued dispatcher jobs.
        using var stop = new CancellationTokenSource(TimeSpan.FromMilliseconds(1200));
        Dispatcher.UIThread.MainLoop(stop.Token);
    }
}
