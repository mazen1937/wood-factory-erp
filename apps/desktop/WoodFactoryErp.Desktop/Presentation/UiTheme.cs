using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Markup.Xaml.MarkupExtensions;
using Avalonia.Media;

namespace WoodFactoryErp.Desktop;

/// <summary>Presentation resources only; no data formatting, validation or business state.</summary>
internal static class UiTheme
{
    internal static event Action<string, bool>? NotificationRequested;
    internal static void Notify(string message, bool success) => NotificationRequested?.Invoke(message, success);
    public static DynamicResourceExtension Ref(string key) => new(key);

    internal static double Metric(string key)
    {
        if (Application.Current is { } app && app.TryGetResource(key, app.ActualThemeVariant, out var resource) && resource is double value) return value;
        // Nonvisual smoke programs deliberately bootstrap a bare Application without resources.
        return key switch { "SidebarBreakpoint" => 1024, "TableColumnWidth" => 160, "TableVirtualizationThreshold" => 100, _ => 0 };
    }

    public static void Bind<T>(AvaloniaObject target, StyledProperty<T> property, string key) =>
        target.Bind(property, Ref(key));

    public static void Status(TextBlock label, string key)
    {
        label.Classes.Set("status", true);
        Bind(label, TextBlock.ForegroundProperty, key);
        AutomationProperties.SetLiveSetting(label, AutomationLiveSetting.Polite);
    }

    public static TextBlock Feedback()
    {
        var label = Text(""); label.Classes.Add("status");
        AutomationProperties.SetLiveSetting(label, AutomationLiveSetting.Polite);
        return label;
    }

    public static TextBlock Text(string text, string type = "TypeBody")
    {
        var label = new TextBlock
        {
            Text = text, TextWrapping = TextWrapping.Wrap,
            HorizontalAlignment = Avalonia.Layout.HorizontalAlignment.Right
        };
        Bind(label, TextBlock.FontSizeProperty, type);
        if (type is "TypeTitle" or "TypeHeading" or "TypeSubheading") label.FontWeight = FontWeight.SemiBold;
        return label;
    }

    public static void FieldLabel(TextBlock label, Control input)
    {
        label.Classes.Add("label");
        AutomationProperties.SetLabeledBy(input, label);
        AutomationProperties.SetName(input, label.Text ?? string.Empty);
    }

    public static PathIcon Icon(string key)
    {
        var icon = new PathIcon();
        Bind(icon, PathIcon.DataProperty, key);
        Bind(icon, Avalonia.Layout.Layoutable.WidthProperty, "IconSize");
        Bind(icon, Avalonia.Layout.Layoutable.HeightProperty, "IconSize");
        return icon;
    }

    public static void Dialog(Window dialog, Window owner)
    {
        // Keep every existing field/action. Constrain the viewport and retain a single scroll region.
        if (dialog.Content is Control body && body is not ScrollViewer)
        {
            dialog.Content = null;
            dialog.Content = new ScrollViewer { Content = body };
        }
        dialog.KeyDown += (_, e) => { if (e.Key == Avalonia.Input.Key.Escape) { dialog.Close(); e.Handled = true; } };
        dialog.Opened += (_, _) =>
        {
            if (owner.ClientSize.Width > 0) dialog.MaxWidth = Math.Max(dialog.MinWidth, owner.ClientSize.Width);
            if (owner.ClientSize.Height > 0) dialog.MaxHeight = Math.Max(dialog.MinHeight, owner.ClientSize.Height);
        };
    }
}
