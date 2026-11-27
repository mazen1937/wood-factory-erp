using System.Globalization;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Templates;
using Avalonia.Layout;

namespace WoodFactoryErp.Desktop;

/// <summary>Read-only presentation of existing row strings; never changes values, order or totals.</summary>
internal static class UiTable
{
    internal static Control Create(string[] headers, IReadOnlyList<string[]> rows)
    {
        if (rows.Count == 0)
        {
            var empty = new StackPanel { Classes = { "section" } };
            empty.Children.Add(UiTheme.Text("لا توجد سجلات للعرض", "TypeHeading"));
            empty.Children.Add(UiTheme.Text("جرّب تغيير البحث أو المرشحات، ثم حدّث البيانات."));
            return new Border { Classes = { "card" }, Child = empty };
        }
        Grid Row(string[] cells, bool header)
        {
            var grid = new Grid { ColumnDefinitions = new ColumnDefinitions(string.Join(",", headers.Select(_ => UiTheme.Metric("TableColumnWidth").ToString(CultureInfo.InvariantCulture)))), Classes = { header ? "tableHeader" : "tableRow" } };
            for (var i = 0; i < cells.Length; i++)
            {
                var cell = UiTheme.Text(cells[i]);
                UiTheme.Bind(cell, Layoutable.MarginProperty, "TableCellInset");
                if (!header && decimal.TryParse(cells[i], NumberStyles.Number, CultureInfo.InvariantCulture, out _)) cell.Classes.Add("numeric");
                ToolTip.SetTip(cell, cells[i]); Grid.SetColumn(cell, i); grid.Children.Add(cell);
            }
            return grid;
        }
        Control body;
        if (rows.Count > UiTheme.Metric("TableVirtualizationThreshold"))
        {
            // ListBox uses a VirtualizingStackPanel by default.
            body = new ListBox
            {
                ItemsSource = rows,
                ItemTemplate = new FuncDataTemplate<string[]>((cells, _) => Row(cells ?? [], false)),
                [!Layoutable.MaxHeightProperty] = UiTheme.Ref("TableViewportHeight")
            };
        }
        else
        {
            // Small tables retain their simple logical tree and avoid container overhead.
            var content = new StackPanel(); foreach (var row in rows) content.Children.Add(Row(row, false));
            body = new ScrollViewer { Content = content, [!Layoutable.MaxHeightProperty] = UiTheme.Ref("TableViewportHeight") };
        }
        var table = new Grid { RowDefinitions = new RowDefinitions("Auto,Auto") };
        table.Children.Add(Row(headers, true)); Grid.SetRow(body, 1); table.Children.Add(body);
        return new ScrollViewer
        {
            HorizontalScrollBarVisibility = Avalonia.Controls.Primitives.ScrollBarVisibility.Auto,
            VerticalScrollBarVisibility = Avalonia.Controls.Primitives.ScrollBarVisibility.Disabled,
            Content = table
        };
    }
}
