using System.Collections;
using System.Reflection;
using System.Text.Json;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Interactivity;
using Avalonia.LogicalTree;
using Avalonia.Threading;
using WoodFactoryErp.Desktop;

try {
AppBuilder.Configure<Application>().UsePlatformDetect().SetupWithoutStarting();
var flags=BindingFlags.Instance|BindingFlags.NonPublic;
var window=(MainWindow)Activator.CreateInstance(typeof(MainWindow),flags,null,new object[]{false},null)!;
object Field(string name)=>typeof(MainWindow).GetField(name,flags)!.GetValue(window)!;
object? Call(string name,params object?[] args)=>typeof(MainWindow).GetMethod(name,flags)!.Invoke(window,args);
void Check(bool value,string message){if(!value)throw new Exception(message);}
Call("BuildAdministration");
var root=(StackPanel)Field("adminRoot");var tabs=root.Children.OfType<TabControl>().Single();var items=((IEnumerable<TabItem>)tabs.ItemsSource!).ToList();
Check(items.Count==5,"Administration has users, role catalog, factory settings, audit and system status");
Check(items.Select(t=>t.Header?.ToString()).SequenceEqual(new[]{"المستخدمون","الأدوار والصلاحيات","بيانات المصنع","سجل الإدارة","حالة النظام"}),"Arabic tab labels are complete");
var password=(TextBox)Field("adminPassword");Check(password.PasswordChar!='\0'&&password.MaxLength==128,"Passwords are masked and bounded");
using var fixture=JsonDocument.Parse("""
{"settings":{"factoryName":"مصنع الاختبار","phone":"123","address":"عنوان","version":2},"summary":{"database":"test","serverTime":"2026-11-27T16:00:00Z","userCount":3,"activeUsers":2,"auditCount":1,"closedPeriods":0},"roles":[{"code":"system_admin","nameAr":"مدير النظام","permissions":["إدارة المستخدمين"]},{"code":"finance_viewer","nameAr":"مراجع المالية","permissions":["عرض المالية"]}]}
""");
Call("RenderAdministration",fixture.RootElement.Clone());
Check(window.Title?.Contains("مصنع الاختبار")==true,"Saved factory name updates actual application branding");
Check(((StackPanel)Field("adminRoleChoices")).Children.OfType<CheckBox>().Count()==2,"Role choices come from the server catalog");
var userType=typeof(MainWindow).GetNestedType("AdminUser",BindingFlags.NonPublic)!;
var user=JsonSerializer.Deserialize("""{"id":"11111111-1111-4111-8111-111111111111","username":"test.admin","displayName":"المستخدم","active":true,"version":4,"roles":["system_admin"]}""",userType,new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
Call("SelectAdminUser",user);
Check(((TextBox)Field("adminUsername")).IsReadOnly,"Existing usernames are stable");
Check(((TextBox)Field("adminDisplayName")).Text=="المستخدم","Selected account populates the edit form");
Check(((StackPanel)Field("adminRoleChoices")).Children.OfType<CheckBox>().Count(c=>c.IsChecked==true)==1,"Role assignments are restored accurately");
password.Text="never-persist-this";Call("HideAdministration");Check(password.Text=="","Leaving administration clears password inputs");
var save=((StackPanel)items[0].Content!).GetLogicalDescendants().OfType<Button>().Single(b=>Equals(b.Content,"حفظ المستخدم والأدوار"));
save.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));Dispatcher.UIThread.RunJobs();
Check(((TextBlock)Field("adminStatus")).Text!.Contains("أكد"),"Mutations require explicit review before posting");
using var audit=JsonDocument.Parse("""
{"items":[{"id":"audit","operationId":"op","actor":"admin","action":"update_user","target":"worker","reason":"تحديث الأدوار","before":{"active":true},"after":{"active":false},"createdAt":"2026-11-27T16:00:00Z"}],"total":26,"page":0,"pageSize":25}
""");
Call("RenderAdminAudit",audit.RootElement.Clone());
Check(((StackPanel)Field("adminAuditRows")).Children.OfType<Expander>().Count()==1,"Audit rows provide expandable before/after evidence");
Check(((Button)Field("adminAuditNext")).IsEnabled&&!((Button)Field("adminAuditPrevious")).IsEnabled,"Audit pagination uses server totals");
Call("ShowHome",null!,new RoutedEventArgs());Check(!((ScrollViewer)Field("administrationPanel")).IsVisible,"Home navigation hides the administration screen");
Call("ClearAdministrationSession");
Check(((ListBox)Field("adminUserList")).ItemsSource is null&&((StackPanel)Field("adminAuditRows")).Children.Count==0,"Sign-out clears account/audit data");
Console.WriteLine("PASS: Administration tabs, server-driven role choices, masked passwords, stable account identity, confirmations, audit pagination, factory branding and session cleanup.");
return 0;
} catch(Exception ex) {Console.Error.WriteLine(ex);return 1;}
