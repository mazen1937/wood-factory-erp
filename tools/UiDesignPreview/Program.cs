using Avalonia;
using Avalonia.Controls;
using Avalonia.Markup.Xaml;
using Avalonia.Markup.Xaml.Styling;
using Avalonia.Media.Imaging;
using Avalonia.Styling;
using Avalonia.Themes.Fluent;
using Avalonia.Threading;

namespace UiDesignPreview;

internal sealed class PreviewApp : Application { }

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        if (args.FirstOrDefault() == "--shell-polish") { ShellPolishReview.Run(); return; }
        if (args.FirstOrDefault() == "--application") { ApplicationReview.Run(args.Skip(1).ToArray()); return; }
        // An isolated renderer: never starts the ERP or creates/restores a session.
        AppBuilder.Configure<PreviewApp>().UsePlatformDetect().SetupWithoutStarting();
        var app = Application.Current!;
        app.Styles.Add(new FluentTheme());
        var baseUri = new Uri("avares://UiDesignPreview/");
        app.Resources.MergedDictionaries.Add(new ResourceInclude(baseUri)
        {
            Source = new Uri(baseUri, "Design/Tokens.axaml")
        });
        app.Styles.Add(new StyleInclude(baseUri)
        {
            Source = new Uri(baseUri, "Design/Components.axaml")
        });
        var output = Path.GetFullPath(args.FirstOrDefault() ?? ".preview/output");
        Directory.CreateDirectory(output);
        foreach (var variant in new[] { "1", "2", "3" })
        {
            var resources = new ResourceInclude(baseUri) { Source = new Uri(baseUri, $"Variants/{variant}/Resources.axaml") };
            var styles = new StyleInclude(baseUri) { Source = new Uri(baseUri, $"Variants/{variant}/Styles.axaml") };
            app.Resources.MergedDictionaries.Add(resources);
            app.Styles.Add(styles);
            foreach (var theme in new[] { "light", "dark" })
            foreach (var size in new[] { (Name: "wide", Width: 1280, Height: 800), (Name: "compact", Width: 800, Height: 600) })
            {
                app.RequestedThemeVariant = theme == "dark" ? ThemeVariant.Dark : ThemeVariant.Light;
                app.Resources["SidebarWidth"] = size.Name == "compact" ? 64d : 224d;
                var scene = (Control)AvaloniaXamlLoader.Load(new Uri(baseUri, $"Variants/{variant}/PreviewScene.axaml"));
                // Native renderer fallback: Headless could not be restored offline.
                // Keep the helper off the desktop and out of the taskbar.
                var window = new Window
                {
                    Width = size.Width, Height = size.Height,
                    WindowDecorations = WindowDecorations.None,
                    Position = new PixelPoint(-30000, -30000),
                    ShowActivated = false, ShowInTaskbar = false,
                    Content = scene
                };
                if (size.Name == "compact")
                {
                    window.Styles.Add(new Style(s => s.OfType<TextBlock>().Class("navLabel"))
                    {
                        Setters = { new Setter(Visual.IsVisibleProperty, false) }
                    });
                }
                window.Show();
                window.Position = new PixelPoint(-30000, -30000);
                scene.Measure(new Size(size.Width, size.Height));
                scene.Arrange(new Rect(0, 0, size.Width, size.Height));
                window.UpdateLayout();
                Dispatcher.UIThread.RunJobs();
                scene.Measure(new Size(size.Width, size.Height));
                scene.Arrange(new Rect(0, 0, size.Width, size.Height));
                using var bitmap = new RenderTargetBitmap(new PixelSize(size.Width, size.Height), new Vector(96, 96));
                bitmap.Render(scene);
                var dir = Path.Combine(output, variant);
                Directory.CreateDirectory(dir);
                var file = Path.Combine(dir, $"{size.Name}-{theme}.png");
                bitmap.Save(file, new PngBitmapEncoderOptions());
                window.Close();
                Console.WriteLine($"Rendered {variant}/{size.Name}-{theme}.png");
            }
            app.Styles.Remove(styles);
            app.Resources.MergedDictionaries.Remove(resources);
        }
        Console.WriteLine("12 AXAML renders completed. Run node tools/UiDesignPreview/serve.mjs to view.");
    }
}
