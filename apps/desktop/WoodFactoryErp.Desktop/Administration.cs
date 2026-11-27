using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Platform.Storage;

namespace WoodFactoryErp.Desktop;

public partial class MainWindow
{
    private ScrollViewer? administrationPanel;
    private StackPanel adminRoot=null!,adminRoleChoices=null!,adminRoleCatalog=null!,adminAuditRows=null!;
    private TextBlock adminStatus=null!,adminUserPageLabel=null!,adminAuditPageLabel=null!,adminSystemStatus=null!,adminSelectedSummary=null!;
    private TextBox adminUserSearch=null!,adminUsername=null!,adminDisplayName=null!,adminPassword=null!,adminReason=null!,adminFactoryName=null!,adminPhone=null!,adminAddress=null!,adminSettingsReason=null!,adminAuditSearch=null!;
    private ListBox adminUserList=null!;
    private CheckBox adminActive=null!,adminConfirm=null!;
    private Button adminUserPrevious=null!,adminUserNext=null!,adminAuditPrevious=null!,adminAuditNext=null!,adminResetButton=null!;
    private readonly Dictionary<string,CheckBox> adminRoleBoxes=[];
    private List<AdminUser> adminUsers=[];
    private AdminUser? adminSelected;
    private JsonElement adminOverview,adminAuditPage;
    private int adminUserPage,adminAuditIndex,adminLoadVersion,adminUsersVersion,adminAuditVersion;
    private bool adminBusy,adminSelecting;
    private string? adminPendingJson,adminPendingFingerprint,adminPendingToken;
    private readonly List<TextBox> adminSecrets=[];
    private readonly List<Window> adminDialogs=[];

    private void InitializeAdministrationNavigation()
    {
        AdminButton.Click+=ShowAdministrationAsync;
        var password=new Button{Content="تغيير كلمة مروري",HorizontalAlignment=HorizontalAlignment.Stretch};
        password.Click+=ShowOwnPasswordAsync;
        if(AdminButton.Parent is StackPanel side)side.Children.Insert(side.Children.IndexOf(AdminButton)+1,password);
    }
    private void HideAdministration()
    {
        ++adminLoadVersion;++adminUsersVersion;++adminAuditVersion;
        if(administrationPanel is not null)administrationPanel.IsVisible=false;
        foreach(var secret in adminSecrets)secret.Text="";
    }
    private void ClearAdministrationSession()
    {
        HideAdministration();adminPendingJson=adminPendingFingerprint=adminPendingToken=null;
        adminOverview=adminAuditPage=default;adminSelected=null;adminUsers=[];
        adminUserList?.ClearValue(ItemsControl.ItemsSourceProperty);adminAuditRows?.Children.Clear();adminRoleChoices?.Children.Clear();adminRoleBoxes.Clear();
        foreach(var input in new[]{adminUsername,adminDisplayName,adminReason,adminFactoryName,adminPhone,adminAddress,adminSettingsReason,adminUserSearch,adminAuditSearch})if(input is not null)input.Text="";
        if(adminSystemStatus is not null)adminSystemStatus.Text="";
        foreach(var dialog in adminDialogs.ToArray())dialog.Close();adminDialogs.Clear();
    }
    private TextBox AdminInput(string hint,int length=160,bool secret=false)
    {
        var input=ExecInput(hint);input.MaxLength=length;
        if(secret){input.PasswordChar='●';adminSecrets.Add(input);}
        return input;
    }
    private void BuildAdministration()
    {
        adminRoot=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd"),[!Avalonia.Layout.Layoutable.MarginProperty]=UiTheme.Ref("InsetMd")};
        administrationPanel=new ScrollViewer{Content=adminRoot,IsVisible=false};((Grid)OrdersPanel.Parent!).Children.Add(administrationPanel);
        adminRoot.Children.Add(ExecText("إدارة البرنامج","TypeTitle"));
        adminRoot.Children.Add(ExecText("المستخدمون والصلاحيات وبيانات المصنع وسجل التغييرات. التعديلات تحتاج اتصالاً بالخادم وتظهر في سجل الإدارة."));
        adminStatus=ExecText("اضغط تحديث لتحميل بيانات الإدارة.");adminRoot.Children.Add(adminStatus);
        AdminButtonFor(adminRoot,"تحديث بيانات الإدارة",async()=>await RefreshAdministrationAsync());
        var users=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd")};
        var search=new StackPanel{Orientation=Orientation.Horizontal,[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};users.Children.Add(search);
        adminUserSearch=AdminInput("اسم الدخول أو اسم المستخدم");adminUserSearch.Width=280;search.Children.Add(adminUserSearch);
        AdminButtonFor(search,"بحث",async()=>{adminUserPage=0;await LoadAdminUsersAsync();});
        adminUserList=new ListBox{MinHeight=100,MaxHeight=220};users.Children.Add(adminUserList);
        adminUserList.SelectionChanged+=(_,_)=>{if(!adminSelecting)SelectAdminUser(adminUserList.SelectedItem as AdminUser);};
        var pages=new StackPanel{Orientation=Orientation.Horizontal,[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};users.Children.Add(pages);
        adminUserPrevious=AdminButtonFor(pages,"السابق",async()=>{if(adminUserPage>0)--adminUserPage;await LoadAdminUsersAsync();});
        adminUserPageLabel=ExecText("");pages.Children.Add(adminUserPageLabel);
        adminUserNext=AdminButtonFor(pages,"التالي",async()=>{++adminUserPage;await LoadAdminUsersAsync();});
        AdminButtonFor(users,"مستخدم جديد",()=>{SelectAdminUser(null);return Task.CompletedTask;});
        var editor=Card(users,"بيانات الحساب","اسم الدخول ثابت بعد الإنشاء. التعطيل يحتفظ بالسجل ولا يحذف المستخدم. تغيير الأدوار أو كلمة المرور ينهي الجلسات القديمة.");
        adminSelectedSummary=ExecText("مستخدم جديد");editor.Children.Add(adminSelectedSummary);
        adminUsername=AdminInput("مثال: warehouse.01",60);Field(editor,"اسم الدخول — حروف إنجليزية وأرقام و . _ -",adminUsername);
        adminDisplayName=AdminInput("الاسم الذي يظهر في البرنامج");Field(editor,"اسم المستخدم بالعربية",adminDisplayName);
        adminActive=new CheckBox{Content="الحساب نشط",IsChecked=true};editor.Children.Add(adminActive);
        adminRoleChoices=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};Field(editor,"الأدوار — يمكن اختيار أكثر من دور",adminRoleChoices);
        editor.Children.Add(ExecText("دون أدوار: عرض البيانات العامة المسموح بها فقط، دون ترحيل إنتاج أو مالية. تفاصيل كل دور في تبويب الأدوار.","TypeCaption"));
        adminPassword=AdminInput("12 إلى 128 حرفاً — لا تحفظ كلمة المرور في الملاحظات",128,true);Field(editor,"كلمة المرور المبدئية / كلمة مرور جديدة لإعادة التعيين",adminPassword);
        adminReason=AdminInput("سبب إنشاء الحساب أو تعديل صلاحياته",500);Field(editor,"سبب التغيير",adminReason);
        adminConfirm=new CheckBox{Content="راجعت الحساب والأدوار وأؤكد التغيير"};editor.Children.Add(adminConfirm);
        AdminButtonFor(editor,"حفظ المستخدم والأدوار",SaveAdminUserAsync);
        adminResetButton=AdminButtonFor(editor,"إعادة تعيين كلمة مرور المستخدم المحدد",ResetAdminPasswordAsync);
        var roles=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd")};roles.Children.Add(ExecText("الأدوار والصلاحيات","TypeTitle"));
        roles.Children.Add(ExecText("الأدوار التالية مرتبطة بفحوص الخادم الفعلية. منح دور يضيف صلاحياته؛ إخفاء زر في الواجهة ليس بديلاً عن فحص الصلاحية. يتم تعيين الأدوار من تبويب المستخدمين."));
        adminRoleCatalog=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};roles.Children.Add(adminRoleCatalog);
        var settings=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd")};var company=Card(settings,"بيانات المصنع","هذه البيانات للتعريف بالمصنع داخل البرنامج. إعدادات الضرائب والحسابات في شاشة المالية، ومعدلات الأجور في الإنتاج.");
        adminFactoryName=AdminInput("اسم المصنع");Field(company,"اسم المصنع",adminFactoryName);
        adminPhone=AdminInput("هاتف التواصل",60);Field(company,"الهاتف",adminPhone);
        adminAddress=AdminInput("عنوان المصنع",500);Field(company,"العنوان",adminAddress);
        company.Children.Add(ExecText("عملة النظام الحالية: جنيه مصري. دقة الحساب الداخلية: 4 منازل. تغيير بيانات المصنع لا يغيّر الحسابات أو التاريخ المالي."));
        adminSettingsReason=AdminInput("سبب تحديث بيانات المصنع",500);Field(company,"سبب التغيير",adminSettingsReason);
        AdminButtonFor(company,"حفظ بيانات المصنع",SaveAdminSettingsAsync);
        var audit=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd")};audit.Children.Add(ExecText("سجل تغييرات الإدارة","TypeTitle"));
        audit.Children.Add(ExecText("يسجل من غيّر الحسابات أو الأدوار أو إعدادات المصنع، ومتى ولماذا، مع القيم السابقة والجديدة. لا يعرض كلمات المرور. حركات الإنتاج والمالية في سجلاتها المرتبطة بالمستندات."));
        var auditSearch=new StackPanel{Orientation=Orientation.Horizontal,[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};audit.Children.Add(auditSearch);
        adminAuditSearch=AdminInput("المستخدم أو الحساب أو العملية أو السبب");adminAuditSearch.Width=280;auditSearch.Children.Add(adminAuditSearch);
        AdminButtonFor(auditSearch,"بحث في السجل",async()=>{adminAuditIndex=0;await LoadAdminAuditAsync();});
        AdminButtonFor(auditSearch,"تصدير الصفحة الحالية CSV",ExportAdminAuditAsync);
        adminAuditRows=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};audit.Children.Add(adminAuditRows);
        var auditPages=new StackPanel{Orientation=Orientation.Horizontal,[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};audit.Children.Add(auditPages);
        adminAuditPrevious=AdminButtonFor(auditPages,"السجل السابق",async()=>{if(adminAuditIndex>0)--adminAuditIndex;await LoadAdminAuditAsync();});
        adminAuditPageLabel=ExecText("");auditPages.Children.Add(adminAuditPageLabel);
        adminAuditNext=AdminButtonFor(auditPages,"السجل التالي",async()=>{++adminAuditIndex;await LoadAdminAuditAsync();});
        var system=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd")};system.Children.Add(ExecText("حالة النظام والاتصال","TypeTitle"));adminSystemStatus=ExecText("لم يتم فحص الاتصال بعد.");system.Children.Add(adminSystemStatus);
        system.Children.Add(ExecText("تعرض هذه الصفحة نتيجة اتصال حقيقية بالخادم وقاعدة البيانات. النسخ الاحتياطي والاستعادة مهمة تشغيلية تشمل قاعدة البيانات وملفات الهندسة؛ لا يوجد زر نسخ احتياطي شكلي أو تأكيد استعادة غير منفذة."));
        system.Children.Add(ExecText("العمل من أكثر من جهاز يحتاج إعداد الاتصال والصلاحيات والنسخ الاحتياطي. ربط الجلسة بجهاز وإدارة الأجهزة الكاملة لم تُنفّذ بعد. قفل الفترات وتوزيع المصروفات الصناعية ليسا جزءاً من شاشة إدارة الحسابات."));
        var tabs=new TabControl{ItemsSource=new[]{new TabItem{Header="المستخدمون",Content=users},new TabItem{Header="الأدوار والصلاحيات",Content=roles},new TabItem{Header="بيانات المصنع",Content=settings},new TabItem{Header="سجل الإدارة",Content=audit},new TabItem{Header="حالة النظام",Content=system}}};adminRoot.Children.Add(tabs);
        SelectAdminUser(null);
    }
    private Button AdminButtonFor(StackPanel panel,string label,Func<Task> action)
    {
        var button=new Button{Content=label,HorizontalAlignment=HorizontalAlignment.Right};panel.Children.Add(button);
        button.Click+=async(_,_)=>{
            if(adminBusy)return;adminBusy=true;adminRoot.IsEnabled=false;
            try{await action();}catch(Exception ex){if(adminStatus is not null)Notice(adminStatus,FriendlyError(ex),false);}
            finally{adminBusy=false;adminRoot.IsEnabled=true;}
        };return button;
    }
    private async void ShowAdministrationAsync(object? sender,RoutedEventArgs e)
    {
        if(string.IsNullOrWhiteSpace(accessToken)||!AdminButton.IsVisible)return;
        if(administrationPanel is null)BuildAdministration();
        HideFinance();HideProductionExecution();HomePanel.IsVisible=MasterDataPanel.IsVisible=InventoryPanel.IsVisible=OrdersPanel.IsVisible=false;
        administrationPanel!.IsVisible=true;
        try{await RefreshAdministrationAsync();}catch(Exception ex){Notice(adminStatus,FriendlyError(ex),false);}
    }
    private async Task<JsonElement> AdminGetAsync(string path,string token)
    {
        using var request=new HttpRequestMessage(HttpMethod.Get,path);request.Headers.Authorization=new("Bearer",token);
        using var response=await HttpClient.SendAsync(request);
        if(response.StatusCode==HttpStatusCode.NotFound)throw new InvalidOperationException("ميزة إدارة البرنامج غير متاحة في الخادم. أعد بناء وتشغيل API وطبّق ترحيل 018.");
        await EnsureApiSuccessAsync(response);return (await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions)).Clone();
    }
    private async Task RefreshAdministrationAsync()
    {
        if(string.IsNullOrWhiteSpace(accessToken))return;
        var token=accessToken;var version=++adminLoadVersion;adminStatus.Text="جارٍ تحميل بيانات الإدارة من الخادم…";
        var data=await AdminGetAsync("administration",token);
        if(version!=adminLoadVersion||token!=accessToken)return;
        RenderAdministration(data);
        await LoadAdminUsersAsync();await LoadAdminAuditAsync();
        if(version==adminLoadVersion&&token==accessToken)Notice(adminStatus,"تم التحديث من الخادم. "+DateTime.Now.ToString("HH:mm:ss"),true);
    }
    private void RenderAdministration(JsonElement data)
    {
        adminOverview=data.Clone();adminRoleBoxes.Clear();adminRoleChoices.Children.Clear();adminRoleCatalog.Children.Clear();
        foreach(var role in data.GetProperty("roles").EnumerateArray()){
            var code=J(role,"code");var name=J(role,"nameAr");var box=new CheckBox{Content=name};adminRoleBoxes[code]=box;adminRoleChoices.Children.Add(box);
            var card=Card(adminRoleCatalog,name);foreach(var permission in role.GetProperty("permissions").EnumerateArray())card.Children.Add(ExecText("• "+permission.GetString()));
        }
        var settings=data.GetProperty("settings");adminFactoryName.Text=J(settings,"factoryName");adminPhone.Text=J(settings,"phone");adminAddress.Text=J(settings,"address");ApplyFactoryIdentity(J(settings,"factoryName"));
        var s=data.GetProperty("summary");adminSystemStatus.Text=$"الاتصال بالخادم وقاعدة البيانات: ناجح\nعنوان API: {HttpClient.BaseAddress}\nقاعدة البيانات: {J(s,"database")}\nوقت الخادم: {J(s,"serverTime")}\nالمستخدمون: {J(s,"userCount")} — النشطون: {J(s,"activeUsers")}\nسجلات الإدارة: {J(s,"auditCount")}\nالفترات المغلقة: {J(s,"closedPeriods")}";
        SelectAdminUser(null);
    }
    private async Task LoadAdminUsersAsync()
    {
        if(string.IsNullOrWhiteSpace(accessToken))return;var token=accessToken;var version=++adminUsersVersion;
        var page=await AdminGetAsync($"administration/users?page={adminUserPage}&search={Uri.EscapeDataString(adminUserSearch.Text??"")}",token);
        if(version!=adminUsersVersion||token!=accessToken)return;
        adminUsers=page.GetProperty("items").Deserialize<List<AdminUser>>(JsonOptions)??[];
        adminSelecting=true;adminUserList.ItemsSource=adminUsers;adminUserList.SelectedItem=null;adminSelecting=false;SelectAdminUser(null);
        var total=page.GetProperty("total").GetInt32();adminUserPageLabel.Text=$"صفحة {adminUserPage+1} — {total} مستخدم";adminUserPrevious.IsEnabled=adminUserPage>0;adminUserNext.IsEnabled=(adminUserPage+1)*25<total;
    }
    private void SelectAdminUser(AdminUser? user)
    {
        adminSelected=user;adminSelecting=true;if(user is null)adminUserList.SelectedItem=null;adminSelecting=false;
        adminUsername.Text=user?.Username??"";adminUsername.IsReadOnly=user is not null;adminDisplayName.Text=user?.DisplayName??"";
        adminActive.IsChecked=user?.Active??true;adminActive.IsEnabled=user is not null;
        foreach(var pair in adminRoleBoxes)pair.Value.IsChecked=user?.Roles.Contains(pair.Key)??false;
        adminPassword.Text=adminReason.Text="";adminConfirm.IsChecked=false;adminResetButton.IsEnabled=user is not null;
        adminSelectedSummary.Text=user is null?"إنشاء مستخدم جديد":$"الحساب المحدد: {user.Username} — النسخة {user.Version}";
    }
    private string[] SelectedAdminRoles()=>adminRoleBoxes.Where(p=>p.Value.IsChecked==true).Select(p=>p.Key).OrderBy(x=>x).ToArray();
    private async Task SaveAdminUserAsync()
    {
        if(adminOverview.ValueKind!=JsonValueKind.Object)throw new InvalidOperationException("حدّث بيانات الإدارة أولاً.");
        if(adminConfirm.IsChecked!=true)throw new InvalidOperationException("راجع الحساب والأدوار ثم أكد التغيير.");
        var body=new Dictionary<string,object?>{["action"]=adminSelected is null?"create_user":"update_user",["displayName"]=Nonempty(adminDisplayName.Text,"اكتب اسم المستخدم."),["roles"]=SelectedAdminRoles(),["reason"]=Nonempty(adminReason.Text,"اكتب سبب التغيير.")};
        if(adminSelected is null){body["username"]=Nonempty(adminUsername.Text,"اكتب اسم الدخول.");body["password"]=ValidAdminPassword(adminPassword.Text);}
        else {body["userId"]=adminSelected.Id;body["expectedVersion"]=adminSelected.Version;body["active"]=adminActive.IsChecked==true;}
        await PostAdministrationAsync(body);adminPassword.Text="";if(accessToken is not null){await LoadAdminUsersAsync();await LoadAdminAuditAsync();Notice(adminStatus,"تم حفظ الحساب والأدوار وتسجيل التغيير.",true);}
    }
    private async Task ResetAdminPasswordAsync()
    {
        if(adminSelected is null)throw new InvalidOperationException("اختر المستخدم أولاً.");
        if(adminConfirm.IsChecked!=true)throw new InvalidOperationException("أكد إعادة تعيين كلمة المرور للحساب المحدد.");
        await PostAdministrationAsync(new(){["action"]="reset_password",["userId"]=adminSelected.Id,["expectedVersion"]=adminSelected.Version,["password"]=ValidAdminPassword(adminPassword.Text),["reason"]=Nonempty(adminReason.Text,"اكتب سبب إعادة التعيين.")});
        adminPassword.Text="";await LoadAdminUsersAsync();await LoadAdminAuditAsync();Notice(adminStatus,"تم تغيير كلمة المرور وإنهاء الجلسات القديمة للمستخدم.",true);
    }
    private static string ValidAdminPassword(string? password)
    {
        if(string.IsNullOrWhiteSpace(password)||password.Length<12||password.Length>128)throw new InvalidOperationException("كلمة المرور من 12 إلى 128 حرفاً ولا تكون فراغات فقط.");return password;
    }
    private async Task SaveAdminSettingsAsync()
    {
        if(adminOverview.ValueKind!=JsonValueKind.Object)throw new InvalidOperationException("حدّث بيانات الإدارة أولاً.");
        await PostAdministrationAsync(new(){["action"]="save_settings",["expectedVersion"]=adminOverview.GetProperty("settings").GetProperty("version").GetInt32(),["factoryName"]=Nonempty(adminFactoryName.Text,"اكتب اسم المصنع."),["phone"]=adminPhone.Text?.Trim()??"",["address"]=adminAddress.Text?.Trim()??"",["reason"]=Nonempty(adminSettingsReason.Text,"اكتب سبب التغيير.")});
        await RefreshAdministrationAsync();adminSettingsReason.Text="";Notice(adminStatus,"تم حفظ بيانات المصنع.",true);
    }
    private async Task<JsonElement> PostAdministrationAsync(Dictionary<string,object?> body)
    {
        if(string.IsNullOrWhiteSpace(accessToken))throw new InvalidOperationException("سجل الدخول أولاً.");
        var token=accessToken;var fingerprint=Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(body,JsonOptions))));
        if(adminPendingJson is not null&&(adminPendingToken!=token||adminPendingFingerprint!=fingerprint))throw new InvalidOperationException("نتيجة الطلب السابق غير مؤكدة. أعد إرسال نفس البيانات أولاً؛ لا تغيّرها قبل معرفة النتيجة.");
        if(adminPendingJson is null){body["operationId"]=Guid.NewGuid().ToString();adminPendingJson=JsonSerializer.Serialize(body,JsonOptions);adminPendingFingerprint=fingerprint;adminPendingToken=token;}
        var submittedJson=adminPendingJson;
        using var submitted=JsonDocument.Parse(submittedJson);var expectedOperation=J(submitted.RootElement,"operationId");
        void ClearOwnPending(){if(adminPendingToken==token&&adminPendingJson==submittedJson)adminPendingJson=adminPendingFingerprint=adminPendingToken=null;}
        using var request=new HttpRequestMessage(HttpMethod.Post,"administration/commands"){Content=new StringContent(submittedJson,Encoding.UTF8,"application/json")};request.Headers.Authorization=new("Bearer",token);
        using var response=await HttpClient.SendAsync(request);
        if((int)response.StatusCode is >=400 and <500)ClearOwnPending();
        await EnsureApiSuccessAsync(response);var result=await response.Content.ReadFromJsonAsync<JsonElement>(JsonOptions);
        if(result.ValueKind!=JsonValueKind.Object||J(result,"operationId")!=expectedOperation)throw new InvalidOperationException("لم يصل تأكيد مطابق للعملية. احتفظ بالبيانات وأعد المحاولة.");
        ClearOwnPending();
        if(token!=accessToken)return result;
        if(result.TryGetProperty("sessionRevoked",out var revoked)&&revoked.GetBoolean()){SignOut(null,new RoutedEventArgs());LoginMessageTextBlock.Text="تم التغيير. سجل الدخول مرة أخرى بالبيانات الحالية.";}
        return result;
    }
    private async Task LoadAdminAuditAsync()
    {
        if(string.IsNullOrWhiteSpace(accessToken))return;var token=accessToken;var version=++adminAuditVersion;
        var data=await AdminGetAsync($"administration/audit?page={adminAuditIndex}&search={Uri.EscapeDataString(adminAuditSearch.Text??"")}",token);
        if(version!=adminAuditVersion||token!=accessToken)return;RenderAdminAudit(data);
    }
    private static string AdminActionLabel(string action)=>action switch{"create_user"=>"إنشاء مستخدم","update_user"=>"تعديل حساب وأدوار","reset_password"=>"إعادة تعيين كلمة مرور","change_password"=>"تغيير كلمة المرور الشخصية","save_settings"=>"تعديل بيانات المصنع",_=>action};
    private void RenderAdminAudit(JsonElement data)
    {
        adminAuditPage=data.Clone();adminAuditRows.Children.Clear();
        foreach(var row in data.GetProperty("items").EnumerateArray()){
            var details=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceSm")};details.Children.Add(ExecText("السبب: "+J(row,"reason")));details.Children.Add(ExecText("السابق: "+row.GetProperty("before").GetRawText()));details.Children.Add(ExecText("الجديد: "+row.GetProperty("after").GetRawText()));
            adminAuditRows.Children.Add(new Expander{Header=$"{J(row,"createdAt")} | {J(row,"actor")} | {AdminActionLabel(J(row,"action"))} | {J(row,"target")}",Content=details});
        }
        var total=data.GetProperty("total").GetInt32();if(total==0)adminAuditRows.Children.Add(ExecText("لا توجد تغييرات تطابق البحث."));
        adminAuditPageLabel.Text=$"صفحة {adminAuditIndex+1} — {total} تغيير";adminAuditPrevious.IsEnabled=adminAuditIndex>0;adminAuditNext.IsEnabled=(adminAuditIndex+1)*25<total;
    }
    private async Task ExportAdminAuditAsync()
    {
        if(adminAuditPage.ValueKind!=JsonValueKind.Object)throw new InvalidOperationException("حمّل سجل الإدارة أولاً.");
        var file=await StorageProvider.SaveFilePickerAsync(new FilePickerSaveOptions{Title="تصدير صفحة سجل الإدارة",SuggestedFileName="administration-audit.csv",DefaultExtension="csv"});if(file is null)return;
        static string Csv(string value){if(value.Length>0&&"=+-@\t\r".Contains(value[0]))value="'"+value;return '"'+value.Replace("\"","\"\"")+'"';}
        await using var stream=await file.OpenWriteAsync();stream.SetLength(0);await using var writer=new StreamWriter(stream,new UTF8Encoding(true));
        await writer.WriteLineAsync("التاريخ,المنفذ,العملية,الحساب,السبب");
        foreach(var row in adminAuditPage.GetProperty("items").EnumerateArray())await writer.WriteLineAsync(string.Join(',',new[]{J(row,"createdAt"),J(row,"actor"),AdminActionLabel(J(row,"action")),J(row,"target"),J(row,"reason")}.Select(Csv)));
        Notice(adminStatus,"تم تصدير الصفحة الحالية من سجل الإدارة.",true);
    }
    private async void ShowOwnPasswordAsync(object? sender,RoutedEventArgs e)
    {
        if(string.IsNullOrWhiteSpace(accessToken))return;
        var ownerToken=accessToken;var dialog=new Window{Title="تغيير كلمة مروري",Width=480,Height=490,WindowStartupLocation=WindowStartupLocation.CenterOwner};
        var root=new StackPanel{[!StackPanel.SpacingProperty]=UiTheme.Ref("SpaceMd"),[!Avalonia.Layout.Layoutable.MarginProperty]=UiTheme.Ref("InsetLg")};dialog.Content=root;
        root.Children.Add(ExecText("تغيير كلمة مروري","TypeTitle"));root.Children.Add(ExecText("بعد الحفظ ستنتهي جلسات حسابك ويجب تسجيل الدخول من جديد."));
        var current=AdminInput("كلمة المرور الحالية",1024,true);var next=AdminInput("كلمة مرور جديدة — 12 حرفاً على الأقل",128,true);var confirm=AdminInput("أعد كتابة كلمة المرور الجديدة",128,true);
        Field(root,"الحالية",current);Field(root,"الجديدة",next);Field(root,"تأكيد الجديدة",confirm);var status=ExecText("");root.Children.Add(status);
        var save=new Button{Content="تغيير كلمة المرور"};root.Children.Add(save);
        save.Click+=async(_,_)=>{save.IsEnabled=false;try{
            if(ownerToken!=accessToken)throw new InvalidOperationException("تغيرت الجلسة. افتح النافذة من جديد.");
            var password=ValidAdminPassword(next.Text);if(password!=confirm.Text)throw new InvalidOperationException("كلمتا المرور الجديدتان غير متطابقتين.");
            if(string.IsNullOrEmpty(current.Text))throw new InvalidOperationException("اكتب كلمة المرور الحالية.");
            await PostAdministrationAsync(new(){["action"]="change_password",["password"]=password,["currentPassword"]=current.Text,["reason"]="تغيير المستخدم لكلمة مروره"});dialog.Close();
        }catch(Exception ex){Notice(status,FriendlyError(ex),false);}finally{save.IsEnabled=true;}};
        adminDialogs.Add(dialog);dialog.Closed+=(_,_)=>{current.Text=next.Text=confirm.Text="";adminSecrets.Remove(current);adminSecrets.Remove(next);adminSecrets.Remove(confirm);adminDialogs.Remove(dialog);};
        UiTheme.Dialog(dialog,this);await dialog.ShowDialog(this);
    }
    private void ApplyFactoryIdentity(string name)
    {
        if(string.IsNullOrWhiteSpace(name))return;Title=name+" — ERP";
        if(Content is Grid root&&root.Children.OfType<TextBlock>().FirstOrDefault() is TextBlock heading)heading.Text=name;
    }
    private async Task LoadFactoryIdentityAsync()
    {
        if(string.IsNullOrWhiteSpace(accessToken))return;var token=accessToken;
        try{var settings=await AdminGetAsync("administration/settings",token);if(token==accessToken)ApplyFactoryIdentity(J(settings,"factoryName"));}catch{/* Branding failure must not hide the authenticated workspace. */}
    }
    private sealed record AdminUser(string Id,string Username,string DisplayName,bool Active,int Version,string[] Roles)
    {
        public override string ToString()=>$"{Username} — {DisplayName} | {(Active?"نشط":"معطل")}";
    }
}
