using System.Collections.Specialized;
using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Controls.Notifications;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.LogicalTree;
using Avalonia.Media;
using Avalonia.VisualTree;

namespace WoodFactoryErp.Desktop;

public partial class MainWindow
{
    private readonly List<NavigationChoice> uiNavigation = [];
    private readonly Dictionary<ScrollViewer, string> uiPages = [];
    private readonly List<Grid> uiMasterForms = [];
    private Border uiSidebar = null!, uiPalette = null!, uiActions = null!;
    private Grid uiWorkspace = null!;
    private TextBlock uiBreadcrumb = null!, uiPreferenceMessage = null!, uiActionMessage = null!;
    private Button uiSearchButton = null!, uiSaveButton = null!;
    private Button uiDisplayButton = null!;
    private IDisposable? uiSaveEnabled;
    private TextBox uiSearch = null!;
    private ListBox uiResults = null!;
    private ComboBox uiThemeChoice = null!, uiDensityChoice = null!;
    private CheckBox uiReduceMotion = null!;
    private Button? uiActionSource;
    private bool uiUpdatingPreferences;
    private ScrollViewer? uiActivePage;
    private WindowNotificationManager? uiNotifications;
    private ProgressBar uiProgress = null!;

    private sealed record NavigationChoice(Button Source, string Label, string Key, string Icon)
    {
        public override string ToString() => Label;
    }

    private void InitializePresentation()
    {
        var root = this.FindControl<Grid>("AppRoot")!;
        uiWorkspace = this.FindControl<Grid>("WorkspaceContent")!;
        uiSidebar = this.FindControl<Border>("SidebarBorder")!;
        var side = this.FindControl<StackPanel>("SidebarStack")!;
        var keys = new[] { "home", "master", "inventory", "orders", "production", "finance", "admin", "password", "exit" };
        var icons = new[] { "Home", "Master", "Inventory", "Orders", "Production", "Finance", "Settings", "Password", "Exit" };
        var buttons = side.Children.OfType<Button>().ToArray();
        for (var i = 0; i < buttons.Length; i++)
        {
            var button = buttons[i];
            var key = keys[Math.Min(i, keys.Length - 1)];
            var label = button.Content?.ToString() ?? key;
            button.Classes.Add("nav");
            ToolTip.SetTip(button, label);
            AutomationProperties.SetName(button, label);
            uiNavigation.Add(new(button, label, key, "Icon" + icons[Math.Min(i, icons.Length - 1)]));
        }
        // Branding is still updated by the existing ApplyFactoryIdentity implementation.
        var factoryTitle = root.Children.OfType<TextBlock>().First();
        factoryTitle.Classes.Add("heading");
        UiTheme.Bind(factoryTitle, TextBlock.FontSizeProperty, "TypeHeading");
        UiTheme.Bind(factoryTitle, MarginProperty, "BrandTitleInset");
        var toolbar = BuildDisplayToolbar();
        root.Children.Insert(0, toolbar);

        uiWorkspace.RowDefinitions = new RowDefinitions("*,Auto");
        uiActions = BuildContextActions();
        Grid.SetRow(uiActions, 1);
        uiWorkspace.Children.Add(uiActions);
        RegisterPage(HomePanel, "home"); RegisterPage(MasterDataPanel, "master");
        RegisterPage(InventoryPanel, "inventory"); RegisterPage(OrdersPanel, "orders");
        uiWorkspace.Children.CollectionChanged += PresentationChildrenChanged;
        StyleStaticForms();
        foreach (var input in new Control[] { UsernameTextBox, PasswordTextBox, OrderCustomerComboBox, OrderNumberTextBox, OrderDateTextBox, OrderControl<TextBox>("OrderProductCodeTextBox"), OrderControl<TextBox>("OrderProductNameTextBox"), OrderControl<TextBox>("OrderWasteTextBox") })
            AutomationProperties.SetIsRequiredForForm(input, true);
        foreach (var tabs in uiWorkspace.GetLogicalDescendants().OfType<TabControl>())
            tabs.SelectionChanged += (_, _) => RefreshContextAction();

        BuildPresentationHome();
        BuildNavigationPalette(root);
        WelcomePanel.PropertyChanged += (_, e) =>
        {
            if (e.Property == IsVisibleProperty)
            {
                uiSearchButton.IsEnabled = WelcomePanel.IsVisible;
                if (!WelcomePanel.IsVisible) CloseNavigationPalette();
            }
        };
        uiSearchButton.IsEnabled = WelcomePanel.IsVisible;
        SizeChanged += (_, _) => RefreshSidebar();
        KeyDown += PresentationKeyDown;
        DisplayPreferences.Changed += DisplayOptionsChanged;
        UiTheme.NotificationRequested += ShowPresentationNotification;
        Opened += (_, _) => uiNotifications = new WindowNotificationManager(this) { Position = NotificationPosition.BottomRight, MaxItems = 3 };
        Closed += (_, _) => { DisplayPreferences.Changed -= DisplayOptionsChanged; uiSaveEnabled?.Dispose(); UiTheme.NotificationRequested -= ShowPresentationNotification; };
        foreach (var status in new[] { OrdersMessageTextBlock, InventoryMessageTextBlock, MasterDataMessageTextBlock })
            status.PropertyChanged += (_, e) => { if (e.Property == TextBlock.TextProperty) RefreshContextStatus(); };
        DisplayOptionsChanged();
        SelectPresentationPage(HomePanel, "home");
    }

    private Border BuildDisplayToolbar()
    {
        var grid = new Grid { ColumnDefinitions = new ColumnDefinitions("Auto,Auto,*,340,Auto"), [!Grid.ColumnSpacingProperty] = UiTheme.Ref("SpaceSm") };
        var collapse = new Button { Classes = { "icon", "ghost" }, Content = UiTheme.Icon("IconMenu") };
        AutomationProperties.SetName(collapse, "طي أو توسيع قائمة الأقسام");
        ToolTip.SetTip(collapse, "طي أو توسيع قائمة الأقسام");
        collapse.Click += (_, _) => DisplayPreferences.Update(DisplayPreferences.Current with { SidebarCollapsed = !DisplayPreferences.Current.SidebarCollapsed });
        Grid.SetColumn(collapse, 4); grid.Children.Add(collapse);
        collapse.Name = "SidebarToggle";

        uiSearchButton = new Button { Content = "انتقال سريع  Ctrl+K", Classes = { "ghost" } };
        Grid.SetColumn(uiSearchButton, 0); grid.Children.Add(uiSearchButton);
        uiSearchButton.Click += (_, _) => OpenNavigationPalette();
        AutomationProperties.SetName(uiSearchButton, "الانتقال السريع إلى قسم");
        AutomationProperties.SetAcceleratorKey(uiSearchButton, "Ctrl+K");

        var display = uiDisplayButton = new Button { Content = "المظهر وخيارات العرض", Classes = { "secondary" } };
        ToolTip.SetTip(display, "المظهر وكثافة العرض وتقليل الحركة");
        AutomationProperties.SetName(display, "خيارات العرض");
        Grid.SetColumn(display, 1); grid.Children.Add(display);
        var options = new StackPanel { Classes = { "section" } };
        uiThemeChoice = new ComboBox { ItemsSource = new[] { "حسب النظام", "فاتح", "داكن" } };
        uiDensityChoice = new ComboBox { ItemsSource = new[] { "مريح", "مضغوط" } };
        Field(options, "المظهر", uiThemeChoice); Field(options, "كثافة العرض", uiDensityChoice);
        uiReduceMotion = new CheckBox { Content = "تقليل الحركة" }; options.Children.Add(uiReduceMotion);
        uiPreferenceMessage = ExecText(""); uiPreferenceMessage.Classes.Add("caption"); options.Children.Add(uiPreferenceMessage);
        var flyout = new Flyout { Content = options }; display.Flyout = flyout;
        void SaveOptions()
        {
            if (uiUpdatingPreferences) return;
            DisplayPreferences.Update(DisplayPreferences.Current with
            {
                Theme = uiThemeChoice.SelectedIndex switch { 1 => "Light", 2 => "Dark", _ => "System" },
                Density = uiDensityChoice.SelectedIndex == 1 ? "Compact" : "Comfortable",
                ReduceMotion = uiReduceMotion.IsChecked == true
            });
        }
        uiThemeChoice.SelectionChanged += (_, _) => SaveOptions();
        uiDensityChoice.SelectionChanged += (_, _) => SaveOptions();
        uiReduceMotion.IsCheckedChanged += (_, _) => SaveOptions();
        uiBreadcrumb = ExecText("", "TypeCaption"); uiBreadcrumb.VerticalAlignment = VerticalAlignment.Center;
        Grid.SetColumn(uiBreadcrumb, 2); grid.Children.Add(uiBreadcrumb);
        return new Border
        {
            [!Border.PaddingProperty] = UiTheme.Ref("ToolbarInset"),
            [!Border.BackgroundProperty] = UiTheme.Ref("SurfaceRaisedBrush"),
            [!Border.BorderBrushProperty] = UiTheme.Ref("BorderSubtleBrush"),
            [!Border.BorderThicknessProperty] = UiTheme.Ref("StrokeBottom"), Child = grid
        };
    }

    private void DisplayOptionsChanged()
    {
        uiUpdatingPreferences = true;
        try
        {
            var options = DisplayPreferences.Current;
            uiThemeChoice.SelectedIndex = options.Theme switch { "Light" => 1, "Dark" => 2, _ => 0 };
            uiDensityChoice.SelectedIndex = options.Density == "Compact" ? 1 : 0;
            uiReduceMotion.IsChecked = options.ReduceMotion;
            uiPreferenceMessage.Text = DisplayPreferences.SaveError ?? "تُحفظ خيارات العرض على هذا الجهاز. يُحترم إعداد تقليل الحركة في Windows أيضًا.";
            RefreshSidebar();
        }
        finally { uiUpdatingPreferences = false; }
    }

    private void RefreshSidebar()
    {
        var narrow = Bounds.Width > 0 && Bounds.Width < UiTheme.Metric("SidebarBreakpoint");
        var compact = DisplayPreferences.Current.SidebarCollapsed || narrow;
        Classes.Set("compact", compact);
        UiTheme.Bind(uiSidebar, WidthProperty, compact ? "SidebarCompactWidth" : "SidebarExpandedWidth");
        uiBreadcrumb.IsVisible = Bounds.Width >= 1100;
        uiSearchButton.Content = compact ? UiTheme.Icon("IconSearch") : "انتقال سريع  Ctrl+K";
        uiDisplayButton.Content = compact ? "المظهر" : "المظهر وخيارات العرض";
        ToolTip.SetTip(uiSearchButton, "الانتقال السريع · Ctrl+K");
        foreach (var form in uiMasterForms)
        {
            form.ColumnDefinitions = new ColumnDefinitions(narrow ? "*" : "*,*");
            var fields = form.Children.OfType<StackPanel>().ToArray();
            form.RowDefinitions = new RowDefinitions(string.Join(",", Enumerable.Repeat("Auto", narrow ? fields.Length : (fields.Length + 1) / 2)));
            for (var i = 0; i < fields.Length; i++)
            {
                Grid.SetRow(fields[i], narrow ? i : i / 2); Grid.SetColumn(fields[i], narrow ? 0 : 1 - i % 2);
            }
        }
        foreach (var item in uiNavigation)
        {
            item.Source.HorizontalContentAlignment = compact ? HorizontalAlignment.Center : HorizontalAlignment.Stretch;
            item.Source.VerticalContentAlignment = VerticalAlignment.Center;
            if (compact)
            {
                item.Source.Content = UiTheme.Icon(item.Icon);
                continue;
            }
            var content = new Grid { ColumnDefinitions = new ColumnDefinitions("*,Auto"), [!Grid.ColumnSpacingProperty] = UiTheme.Ref("SpaceSm") };
            if (!compact)
            {
                var label = ExecText(item.Label); label.VerticalAlignment = VerticalAlignment.Center; content.Children.Add(label);
            }
            var icon = UiTheme.Icon(item.Icon); Grid.SetColumn(icon, 1); content.Children.Add(icon); item.Source.Content = content;
        }
    }

    private void PresentationChildrenChanged(object? sender, NotifyCollectionChangedEventArgs e)
    {
        if (e.NewItems is null) return;
        foreach (var panel in e.NewItems.OfType<ScrollViewer>())
        {
            var key = panel == financePanel ? "finance" : panel == executionPanel ? "production" : "admin";
            // The field is assigned before each panel is appended in the existing builders.
            RegisterPage(panel, key);
            foreach (var tabs in panel.GetLogicalDescendants().OfType<TabControl>())
                tabs.SelectionChanged += (_, _) => RefreshContextAction();
        }
    }

    private void RegisterPage(ScrollViewer panel, string key)
    {
        if (!uiPages.TryAdd(panel, key)) return;
        panel.PropertyChanged += (_, e) => { if (e.Property == IsVisibleProperty && panel.IsVisible) SelectPresentationPage(panel, key); };
    }

    private void SelectPresentationPage(ScrollViewer panel, string key)
    {
        if (panel.Content is StackPanel stack) ArrangePageHeader(stack);
        LabelPresentationFields(panel);
        uiActivePage = panel;
        var selected = uiNavigation.FirstOrDefault(n => n.Key == key);
        uiBreadcrumb.Text = selected is null ? "" : "مساحة المصنع / " + selected.Label;
        foreach (var nav in uiNavigation) nav.Source.Classes.Set("active", nav.Key == key);
        RefreshContextAction();
    }

    private Border BuildContextActions()
    {
        var content = new Grid { ColumnDefinitions = new ColumnDefinitions("Auto,*"), RowDefinitions = new RowDefinitions("Auto,Auto"), [!Grid.ColumnSpacingProperty] = UiTheme.Ref("SpaceMd") };
        uiSaveButton = new Button { Classes = { "primary" } };
        uiSaveButton.Click += (_, _) => { if (uiActionSource is { IsEnabled: true }) uiActionSource.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); };
        content.Children.Add(uiSaveButton);
        uiActionMessage = ExecText("راجع البيانات قبل الحفظ.", "TypeCaption"); Grid.SetColumn(uiActionMessage, 1); content.Children.Add(uiActionMessage);
        uiProgress = new ProgressBar { IsVisible = false, Value = 50, [!MarginProperty] = UiTheme.Ref("InsetTop") };
        Grid.SetRow(uiProgress, 1); Grid.SetColumnSpan(uiProgress, 2); content.Children.Add(uiProgress);
        return new Border { Classes = { "card" }, Child = content, IsVisible = false };
    }

    private void RefreshContextAction()
    {
        if (uiActions is null) return;
        Button? source = null;
        if (uiActivePage == InventoryPanel) source = PostReceiptButton;
        if (uiActivePage == MasterDataPanel)
        {
            var index = this.FindControl<TabControl>("MasterDataTabs")!.SelectedIndex;
            source = index switch { 0 => SaveUnitButton, 1 => SaveWarehouseButton, 2 => SavePartyButton, 3 => SaveItemButton, _ => null };
        }
        if (uiActivePage == OrdersPanel && orderWorkspaceTabs.SelectedIndex == 0) source = CreateOrderButton;
        uiActionSource = source;
        uiSaveEnabled?.Dispose(); uiSaveEnabled = null;
        uiActions.IsVisible = source is not null;
        if (source is null) return;
        uiSaveButton.Content = source.Content;
        // Mirror the existing button's enabled state; never bypass an existing command guard.
        uiSaveEnabled = uiSaveButton.Bind(IsEnabledProperty, source.GetObservable(IsEnabledProperty));
        AutomationProperties.SetName(uiSaveButton, source.Content?.ToString() ?? "حفظ");
        ToolTip.SetTip(uiSaveButton, "حفظ النموذج الحالي · Ctrl+S");
        RefreshContextStatus();
    }

    private void RefreshContextStatus()
    {
        if (uiActionMessage is null) return;
        var status = uiActivePage == OrdersPanel ? OrdersMessageTextBlock : uiActivePage == InventoryPanel ? InventoryMessageTextBlock : uiActivePage == MasterDataPanel ? MasterDataMessageTextBlock : null;
        uiActionMessage.Text = string.IsNullOrWhiteSpace(status?.Text) ? "راجع البيانات قبل الحفظ." : status.Text;
        uiProgress.IsVisible = status?.Text?.TrimStart().StartsWith("جار", StringComparison.Ordinal) == true;
        uiProgress.IsIndeterminate = uiProgress.IsVisible && !DisplayPreferences.ReducedMotion;
    }

    private void ShowPresentationNotification(string message, bool success)
    {
        if (IsVisible && !string.IsNullOrWhiteSpace(message))
            uiNotifications?.Show(new Notification(success ? "تمت العملية" : "تعذر إتمام العملية", message, success ? NotificationType.Success : NotificationType.Error) { Expiration = TimeSpan.FromSeconds(4) });
    }

    private static void ArrangePageHeader(StackPanel stack)
    {
        if (stack.Children.OfType<Grid>().Any(g => g.Name == "PresentationHeader")) return;
        var heading = stack.Children.OfType<TextBlock>().FirstOrDefault();
        var refresh = stack.Children.OfType<Button>().FirstOrDefault();
        if (heading is null || refresh is null) return;
        stack.Children.Remove(heading); stack.Children.Remove(refresh);
        var row = new Grid { Name = "PresentationHeader", ColumnDefinitions = new ColumnDefinitions("Auto,*"), [!Grid.ColumnSpacingProperty] = UiTheme.Ref("SpaceMd") };
        heading.VerticalAlignment = VerticalAlignment.Center; Grid.SetColumn(heading, 1);
        row.Children.Add(refresh); row.Children.Add(heading); stack.Children.Insert(0, row);
    }

    private void StyleStaticForms()
    {
        var tabs = this.FindControl<TabControl>("MasterDataTabs")!;
        foreach (var item in tabs.Items.OfType<TabItem>())
        {
            if (item.Content is not StackPanel form) continue;
            item.Content = null; form.Classes.Add("section");
            item.Content = new Border { Classes = { "card" }, Child = form };
            uiMasterForms.AddRange(form.GetLogicalDescendants().OfType<Grid>().Where(g => g.Classes.Contains("masterForm")));
        }
        LabelPresentationFields(this);
    }

    private static void LabelPresentationFields(Control root)
    {
        foreach (var panel in root.GetLogicalDescendants().OfType<StackPanel>())
        {
            for (var i = 1; i < panel.Children.Count; i++)
            {
                if (panel.Children[i - 1] is not TextBlock label || string.IsNullOrWhiteSpace(label.Text)) continue;
                var input = panel.Children[i];
                if (input is TextBox or ComboBox or AutoCompleteBox) UiTheme.FieldLabel(label, input);
                else if (input is ProductionPicker && input.GetLogicalDescendants().OfType<AutoCompleteBox>().FirstOrDefault() is { } box) UiTheme.FieldLabel(label, box);
            }
        }
    }

    private void BuildNavigationPalette(Grid root)
    {
        uiSearch = ExecInput("ابحث باسم القسم أو inventory / orders / production / finance");
        AutomationProperties.SetName(uiSearch, "البحث في أقسام البرنامج");
        uiResults = new ListBox { MaxHeight = 360 };
        uiResults.DoubleTapped += (_, _) => NavigatePalette();
        var close = new Button { Content = "إغلاق  Esc", Classes = { "ghost" } }; close.Click += (_, _) => CloseNavigationPalette();
        var body = new StackPanel { Classes = { "section" } };
        body.Children.Add(ExecText("الانتقال إلى قسم", "TypeHeading")); body.Children.Add(uiSearch); body.Children.Add(uiResults); body.Children.Add(close);
        KeyboardNavigation.SetTabNavigation(body, KeyboardNavigationMode.Cycle);
        var card = new Border { Classes = { "card" }, [!MaxWidthProperty] = UiTheme.Ref("PaletteWidth"), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Child = body, [!MarginProperty] = UiTheme.Ref("InsetLg") };
        uiPalette = new Border { IsVisible = false, Child = card, [!Border.BackgroundProperty] = UiTheme.Ref("ScrimBrush") };
        uiPalette.PointerPressed += (_, e) => { if (e.Source == uiPalette) CloseNavigationPalette(); };
        Grid.SetRowSpan(uiPalette, 2); root.Children.Add(uiPalette);
        uiSearch.TextChanged += (_, _) => FilterNavigationPalette();
    }

    private void FilterNavigationPalette()
    {
        var query = uiSearch.Text?.Trim() ?? "";
        uiResults.ItemsSource = uiNavigation.Where(n => n.Key != "exit" && n.Source.IsVisible && n.Source.IsEnabled && (n.Label.Contains(query, StringComparison.CurrentCultureIgnoreCase) || n.Key.Contains(query, StringComparison.OrdinalIgnoreCase))).ToList();
        uiResults.SelectedIndex = uiResults.ItemCount > 0 ? 0 : -1;
    }

    private void OpenNavigationPalette()
    {
        if (!WelcomePanel.IsVisible) return;
        uiPalette.IsVisible = true; uiSearch.Text = ""; FilterNavigationPalette(); uiSearch.Focus();
    }

    private void CloseNavigationPalette()
    {
        if (uiPalette is null || !uiPalette.IsVisible) return;
        uiPalette.IsVisible = false; uiSearchButton.Focus();
    }

    private void NavigatePalette()
    {
        if (uiResults.SelectedItem is not NavigationChoice item || !item.Source.IsEnabled || !item.Source.IsVisible) return;
        CloseNavigationPalette(); item.Source.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
    }

    private void PresentationKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.Key == Key.Escape && uiPalette.IsVisible) { CloseNavigationPalette(); e.Handled = true; }
        else if (e.Key == Key.Enter && uiPalette.IsVisible) { NavigatePalette(); e.Handled = true; }
        else if (e.KeyModifiers == KeyModifiers.Control && e.Key == Key.K) { OpenNavigationPalette(); e.Handled = true; }
        else if (e.KeyModifiers == KeyModifiers.Control && e.Key == Key.S && !uiPalette.IsVisible && uiActionSource is { IsEnabled: true } && WelcomePanel.IsVisible)
        { uiActionSource.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); e.Handled = true; }
        else if (e.KeyModifiers == KeyModifiers.Control && e.Key == Key.F && WelcomePanel.IsVisible && uiActivePage is not null)
        {
            Control? search = uiActivePage == InventoryPanel ? inventorySearch : uiActivePage == OrdersPanel ? orderSearchPicker : uiActivePage == financePanel ? financeSearch : null;
            var input = search is TextBox box ? (Control)box : search?.GetLogicalDescendants().OfType<AutoCompleteBox>().FirstOrDefault();
            if (input is null || !input.IsEffectivelyVisible)
                input = uiActivePage.GetVisualDescendants().OfType<AutoCompleteBox>().FirstOrDefault(c => c.IsEffectivelyVisible);
            if (input?.IsEffectivelyVisible == true) { input.Focus(); e.Handled = true; }
        }
    }

    private void BuildPresentationHome()
    {
        var home = (StackPanel)HomePanel.Content!; home.Children.Clear(); home.Classes.Add("section");
        home.Children.Add(ExecText("مساحة عمل المصنع", "TypeTitle"));
        home.Children.Add(ExecText("اختر قسمًا لمتابعة العمل. تظل الطلبات والمخزون والإنتاج والحسابات في أماكنها المعتادة."));
        var grid = new UniformGrid { Columns = 2 }; home.Children.Add(grid);
        foreach (var item in uiNavigation.Where(n => n.Key is "orders" or "inventory" or "production" or "finance" or "master" or "admin"))
        {
            var panel = new StackPanel { Classes = { "section" } }; panel.Children.Add(ExecText(item.Label, "TypeHeading"));
            var button = new Button { Content = "فتح القسم", Classes = { "secondary" } }; panel.Children.Add(button);
            button.Click += (_, _) => { if (item.Source.IsEnabled && item.Source.IsVisible) item.Source.RaiseEvent(new RoutedEventArgs(Button.ClickEvent)); };
            var card = new Border { Classes = { "card" }, Child = panel, [!MarginProperty] = UiTheme.Ref("InsetSm") };
            card.Bind(IsVisibleProperty, item.Source.GetObservable(IsVisibleProperty));
            button.Bind(IsEnabledProperty, item.Source.GetObservable(IsEnabledProperty)); grid.Children.Add(card);
        }
        home.Children.Add(ExecText("تلميح: Ctrl+K للانتقال السريع، Ctrl+F للبحث في الشاشة، وCtrl+S للحفظ حين يظهر شريط الحفظ.", "TypeCaption"));
    }
}
