import fs from 'node:fs';
import path from 'node:path';

// Generates presentation resources and the three comparable, noninteractive AXAML scenes.
// Deliberately imports no desktop application, API client, models, or business services.
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const root = path.resolve(here, '../..');
const design = path.join(root, 'apps/desktop/WoodFactoryErp.Desktop/Resources/Design');
const write = (p, text) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text, 'utf8'); };
const initialize = (p, text) => { if (!fs.existsSync(p)) write(p, text); };
const ns = 'xmlns="https://github.com/avaloniaui" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const palettes = {
 Light: { Surface:'#F3F3EF',SurfaceRaised:'#FAFAF7',SurfaceSunken:'#E9ECE7',Sidebar:'#EAEDE7',Border:'#7E8985',BorderSubtle:'#D6DDD7',TextPrimary:'#24322F',TextSecondary:'#52615B',TextDisabled:'#68766F',Accent:'#236454',AccentHover:'#1B5546',AccentPressed:'#134538',OnAccent:'#FAFAF7',Success:'#286344',SuccessSubtle:'#E3EFE5',Warning:'#795016',WarningSubtle:'#F3EAD8',Danger:'#A13D3D',DangerSubtle:'#F4E5E3',Info:'#355F83',InfoSubtle:'#E4ECF3',Selection:'#DEEAE2',HoverOverlay:'#E3E9E2',FocusRing:'#236454' },
 Dark: { Surface:'#1C2426',SurfaceRaised:'#242E30',SurfaceSunken:'#172022',Sidebar:'#202A2C',Border:'#7E918D',BorderSubtle:'#3A4B4B',TextPrimary:'#E6ECE7',TextSecondary:'#B6C6BE',TextDisabled:'#93A69D',Accent:'#94C5AE',AccentHover:'#ACD5C2',AccentPressed:'#7FB59B',OnAccent:'#18322A',Success:'#9DC8A9',SuccessSubtle:'#293E31',Warning:'#DEC18C',WarningSubtle:'#423B2C',Danger:'#E5ACAA',DangerSubtle:'#482F31',Info:'#ABC8E4',InfoSubtle:'#2B3D4B',Selection:'#30483E',HoverOverlay:'#31403F',FocusRing:'#94C5AE' }
};
initialize(path.join(design,'Tokens.axaml'), `<ResourceDictionary ${ns} xmlns:sys="using:System">
  <!-- Foundation values are defined here only. Views consume semantic resources. -->
  <FontFamily x:Key="FontSans">Segoe UI, Tahoma, Arial</FontFamily>
  <FontFamily x:Key="FontNumeric">Cascadia Mono, Consolas, monospace</FontFamily>
${Object.entries({Display:32,Title:26,Heading:20,Subheading:17,Body:14,BodySmall:13,Caption:12,Label:13,Numeric:14}).map(([k,v])=>`  <sys:Double x:Key="Type${k}">${v}</sys:Double>`).join('\n')}
${Object.entries({Xs:4,Sm:8,Md:16,Lg:24,Xl:32}).map(([k,v])=>`  <sys:Double x:Key="Space${k}">${v}</sys:Double>\n  <Thickness x:Key="Inset${k}">${v}</Thickness>`).join('\n')}
  <Thickness x:Key="InsetInput">12,8</Thickness>
  <Thickness x:Key="InsetButton">16,8</Thickness>
  <Thickness x:Key="InsetBadge">8,4</Thickness>
  <Thickness x:Key="Stroke">1</Thickness>
  <Thickness x:Key="FocusStroke">2</Thickness>
  <CornerRadius x:Key="RadiusSmall">4</CornerRadius>
  <CornerRadius x:Key="RadiusMedium">8</CornerRadius>
  <CornerRadius x:Key="RadiusLarge">12</CornerRadius>
  <sys:Double x:Key="ControlHeightComfortable">44</sys:Double>
  <sys:Double x:Key="ControlHeightCompact">32</sys:Double>
  <sys:Double x:Key="ControlHeight">44</sys:Double>
  <sys:Double x:Key="SidebarWidth">224</sys:Double>
  <sys:Double x:Key="SidebarCollapsedWidth">64</sys:Double>
  <ResourceDictionary.ThemeDictionaries>
${Object.entries(palettes).map(([theme,p])=>`    <ResourceDictionary x:Key="${theme}">\n${Object.entries(p).map(([k,v])=>`      <SolidColorBrush x:Key="${k}Brush" Color="${v}" />`).join('\n')}\n    </ResourceDictionary>`).join('\n')}
  </ResourceDictionary.ThemeDictionaries>
</ResourceDictionary>\n`);

const styles = `<Styles ${ns}>
  <Style Selector="TabItem /template/ ContentPresenter"><Setter Property="FontSize" Value="{DynamicResource TypeBody}"/></Style>
  <Style Selector="TextBox"><Setter Property="PlaceholderForeground" Value="{DynamicResource TextSecondaryBrush}"/></Style>
  <Style Selector="ComboBox"><Setter Property="Background" Value="{DynamicResource SurfaceRaisedBrush}"/><Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/><Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/></Style>
  <Style Selector="Window"><Setter Property="Background" Value="{DynamicResource SurfaceBrush}"/><Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/><Setter Property="FontFamily" Value="{DynamicResource FontSans}"/><Setter Property="FontSize" Value="{DynamicResource TypeBody}"/></Style>
  <Style Selector="TextBlock"><Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/><Setter Property="FontSize" Value="{DynamicResource TypeBody}"/><Setter Property="TextWrapping" Value="Wrap"/></Style>
  <Style Selector="TextBlock.title"><Setter Property="FontSize" Value="{DynamicResource TypeTitle}"/><Setter Property="FontWeight" Value="SemiBold"/></Style>
  <Style Selector="TextBlock.heading"><Setter Property="FontSize" Value="{DynamicResource TypeHeading}"/><Setter Property="FontWeight" Value="SemiBold"/></Style>
  <Style Selector="TextBlock.label"><Setter Property="FontSize" Value="{DynamicResource TypeLabel}"/><Setter Property="FontWeight" Value="SemiBold"/><Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/></Style>
  <Style Selector="TextBlock.caption"><Setter Property="FontSize" Value="{DynamicResource TypeCaption}"/><Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/></Style>
  <Style Selector="TextBlock.muted"><Setter Property="Foreground" Value="{DynamicResource TextSecondaryBrush}"/></Style>
  <Style Selector="TextBlock.numeric"><Setter Property="FontFamily" Value="{DynamicResource FontNumeric}"/><Setter Property="FontSize" Value="{DynamicResource TypeNumeric}"/><Setter Property="TextAlignment" Value="Right"/></Style>
  <Style Selector="Border.card"><Setter Property="Background" Value="{DynamicResource SurfaceRaisedBrush}"/><Setter Property="BorderBrush" Value="{DynamicResource BorderSubtleBrush}"/><Setter Property="BorderThickness" Value="{DynamicResource Stroke}"/><Setter Property="Padding" Value="{DynamicResource InsetMd}"/><Setter Property="CornerRadius" Value="{DynamicResource RadiusLarge}"/></Style>
  <Style Selector="Border.badge"><Setter Property="Background" Value="{DynamicResource InfoSubtleBrush}"/><Setter Property="Padding" Value="{DynamicResource InsetBadge}"/><Setter Property="CornerRadius" Value="{DynamicResource RadiusSmall}"/></Style>
  <Style Selector="Border.badge TextBlock"><Setter Property="Foreground" Value="{DynamicResource InfoBrush}"/><Setter Property="FontSize" Value="{DynamicResource TypeCaption}"/></Style>
  <Style Selector="Button"><Setter Property="MinHeight" Value="{DynamicResource ControlHeight}"/><Setter Property="Padding" Value="{DynamicResource InsetButton}"/><Setter Property="CornerRadius" Value="{DynamicResource RadiusMedium}"/><Setter Property="Background" Value="{DynamicResource SurfaceRaisedBrush}"/><Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/><Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/><Setter Property="BorderThickness" Value="{DynamicResource Stroke}"/><Setter Property="Cursor" Value="Hand"/></Style>
  <Style Selector="Button.primary"><Setter Property="Background" Value="{DynamicResource AccentBrush}"/><Setter Property="Foreground" Value="{DynamicResource OnAccentBrush}"/><Setter Property="BorderBrush" Value="{DynamicResource AccentBrush}"/></Style>
  <Style Selector="Button.primary:pointerover /template/ ContentPresenter"><Setter Property="Background" Value="{DynamicResource AccentHoverBrush}"/><Setter Property="Foreground" Value="{DynamicResource OnAccentBrush}"/></Style>
  <Style Selector="Button.primary:pressed /template/ ContentPresenter"><Setter Property="Background" Value="{DynamicResource AccentPressedBrush}"/></Style>
  <Style Selector="Button.ghost"><Setter Property="Background" Value="Transparent"/><Setter Property="BorderThickness" Value="0"/></Style>
  <Style Selector="Button.nav"><Setter Property="Padding" Value="{DynamicResource InsetSm}"/><Setter Property="HorizontalContentAlignment" Value="Right"/><Setter Property="HorizontalAlignment" Value="Stretch"/><Setter Property="Background" Value="Transparent"/><Setter Property="BorderThickness" Value="0"/></Style>
  <Style Selector="Button.active"><Setter Property="Background" Value="{DynamicResource SelectionBrush}"/><Setter Property="Foreground" Value="{DynamicResource AccentBrush}"/><Setter Property="FontWeight" Value="SemiBold"/></Style>
  <Style Selector="Button:focus-visible"><Setter Property="BorderBrush" Value="{DynamicResource FocusRingBrush}"/><Setter Property="BorderThickness" Value="{DynamicResource FocusStroke}"/></Style>
  <Style Selector="TextBox"><Setter Property="MinHeight" Value="{DynamicResource ControlHeight}"/><Setter Property="Padding" Value="{DynamicResource InsetInput}"/><Setter Property="Background" Value="{DynamicResource SurfaceRaisedBrush}"/><Setter Property="Foreground" Value="{DynamicResource TextPrimaryBrush}"/><Setter Property="BorderBrush" Value="{DynamicResource BorderBrush}"/><Setter Property="CornerRadius" Value="{DynamicResource RadiusMedium}"/></Style>
  <Style Selector="ComboBox"><Setter Property="MinHeight" Value="{DynamicResource ControlHeight}"/><Setter Property="HorizontalAlignment" Value="Stretch"/></Style>
  <Style Selector="TabControl"><Setter Property="Background" Value="Transparent"/></Style>
</Styles>\n`;
initialize(path.join(design,'Components.axaml'),styles);

// Identical existing workspace and navigation destinations in all three scenes.
const source=fs.readFileSync(path.join(root,'apps/desktop/WoodFactoryErp.Desktop/MainWindow.axaml'),'utf8');
const nav=[...source.matchAll(/<Button\b[^>]*(?:Click="Show[^\"]+"[^>]*Content="([^"]+)"|Content="([^"]+)"[^>]*Click="Show[^\"]+")[^>]*\/>/g)].map(m=>m[1]||m[2]);
nav.push('إدارة البرنامج','تغيير كلمة المرور','تسجيل الخروج');
const identities=[
 {id:'1',name:'A · Workshop Classic',summary:'A familiar enterprise workspace. Blue accent, clear section rules, restrained rounding.',accent:['#355E87','#A5C3E3'],layout:'classic'},
 {id:'2',name:'B · Quiet Timber',summary:'Warm neutral surfaces, muted forest accent, calm cards and generous breathing room.',accent:['#236454','#94C5AE'],layout:'quiet'},
 {id:'3',name:'C · Precision Desk',summary:'Graphite workspace, timber accent and tighter geometry for frequent data entry.',accent:['#79501D','#DEC18C'],layout:'precision'}
];
function label(s,cls='') { return `<TextBlock Classes="${cls}" Text="${esc(s)}" HorizontalAlignment="Right"/>`; }
function field(title,content,wide=false) { return `<StackPanel Spacing="{DynamicResource SpaceSm}" ${wide?'Grid.ColumnSpan="2"':''}>${label(title,'label')}<TextBox Text="${esc(content)}" HorizontalContentAlignment="Right"/></StackPanel>`; }
const iconPaths=['M2,2 H8 V8 H2 Z M12,2 H18 V8 H12 Z M2,12 H8 V18 H2 Z M12,12 H18 V18 H12 Z','M2,3 H18 V17 H2 Z M6,7 H14 V9 H6 Z M6,12 H14 V14 H6 Z','M2,5 L10,1 L18,5 V16 L10,20 L2,16 Z M9,8 H11 V17 H9 Z','M4,1 H15 L19,5 V19 H4 Z M7,8 H16 V10 H7 Z M7,13 H16 V15 H7 Z','M2,8 H5 V18 H2 Z M7,3 H10 V18 H7 Z M12,6 H15 V18 H12 Z M17,1 H20 V18 H17 Z','M2,3 H19 V17 H2 Z M5,7 H16 V9 H5 Z M5,12 H11 V14 H5 Z'];
for(const v of identities) {
 const dir=path.join(here,'Variants',v.id);
 const resources=`<ResourceDictionary ${ns}><ResourceDictionary.ThemeDictionaries>${['Light','Dark'].map((t,i)=>`<ResourceDictionary x:Key="${t}"><SolidColorBrush x:Key="AccentBrush" Color="${v.accent[i]}"/><SolidColorBrush x:Key="AccentHoverBrush" Color="${v.accent[i]}"/><SolidColorBrush x:Key="FocusRingBrush" Color="${v.accent[i]}"/>${v.id==='3'?`<SolidColorBrush x:Key="SelectionBrush" Color="${i?'#423B2C':'#F0E8DB'}"/>`:v.id==='1'?`<SolidColorBrush x:Key="SelectionBrush" Color="${i?'#2B3D4B':'#E4ECF3'}"/>`:''}</ResourceDictionary>`).join('')}</ResourceDictionary.ThemeDictionaries>${v.id==='1'?'<CornerRadius x:Key="RadiusLarge">6</CornerRadius>':v.id==='3'?'<CornerRadius x:Key="RadiusLarge">4</CornerRadius><CornerRadius x:Key="RadiusMedium">4</CornerRadius>':''}</ResourceDictionary>`;
 write(path.join(dir,'Resources.axaml'),resources);
 write(path.join(dir,'Styles.axaml'),`<Styles ${ns}><Style Selector="Border.section"><Setter Property="BorderBrush" Value="{DynamicResource ${v.id==='1'?'Border':'BorderSubtle'}Brush}"/><Setter Property="BorderThickness" Value="{DynamicResource Stroke}"/><Setter Property="Background" Value="{DynamicResource SurfaceRaisedBrush}"/><Setter Property="CornerRadius" Value="{DynamicResource RadiusLarge}"/><Setter Property="Padding" Value="{DynamicResource Inset${v.id==='2'?'Lg':'Md'}}"/></Style></Styles>`);
 const navItems=nav.map((n,i)=>`<Button Classes="nav ${i===3?'active':''}" ToolTip.Tip="${esc(n)}" AutomationProperties.Name="${esc(n)}"><Grid ColumnDefinitions="*,Auto" ColumnSpacing="{DynamicResource SpaceSm}"><TextBlock Classes="navLabel" Text="${esc(n)}" TextWrapping="Wrap" VerticalAlignment="Center"/><PathIcon Grid.Column="1" Width="18" Height="18" Data="${iconPaths[i%iconPaths.length]}" Foreground="{DynamicResource ${i===3?'Accent':'TextSecondary'}Brush}"/></Grid></Button>`).join('');
 const cards=`<Border Classes="section"><StackPanel Spacing="{DynamicResource SpaceMd}"><Grid ColumnDefinitions="*,Auto">${label('بيانات الطلب','heading')}<Border Grid.Column="1" Classes="badge"><TextBlock Text="مسودة · لم يُحفظ بعد"/></Border></Grid><Grid ColumnDefinitions="*,*" RowDefinitions="Auto,Auto" ColumnSpacing="{DynamicResource SpaceMd}" RowSpacing="{DynamicResource SpaceMd}"><StackPanel Grid.Column="1" Spacing="{DynamicResource SpaceSm}">${label('العميل','label')}<ComboBox SelectedIndex="0"><ComboBoxItem Content="اختر العميل"/></ComboBox></StackPanel>${field('كود الطلب','SO-2026-001')}<StackPanel Grid.Row="1" Grid.ColumnSpan="2" Spacing="{DynamicResource SpaceSm}">${label('اسم الطلب / المنتج','label')}<TextBox PlaceholderText="أدخل اسم الطلب" HorizontalContentAlignment="Right"/></StackPanel></Grid><Grid ColumnDefinitions="*,*" ColumnSpacing="{DynamicResource SpaceMd}"><StackPanel Grid.Column="1" Spacing="{DynamicResource SpaceSm}">${label('تاريخ البدء','label')}<TextBox PlaceholderText="YYYY-MM-DD"/></StackPanel>${field('تاريخ التسليم · اختياري','')}</Grid><TextBlock Classes="caption" Text="نفس الحقول الحالية · لا تغيير في البيانات أو خطوات العمل" HorizontalAlignment="Right"/></StackPanel></Border>
 <Border Classes="section"><StackPanel Spacing="{DynamicResource SpaceMd}">${label('ملفات ومرفقات الطلب','heading')}<TextBlock Classes="muted" Text="أضف قوائم التقطيع وصور المنتج مع اسم ووصف ولون لكل مرفق." HorizontalAlignment="Right"/><Border Background="{DynamicResource SurfaceSunkenBrush}" CornerRadius="{DynamicResource RadiusMedium}" Padding="{DynamicResource InsetMd}"><Grid ColumnDefinitions="Auto,*"><Button Content="اختيار ملف من الجهاز"/><StackPanel Grid.Column="1" Spacing="{DynamicResource SpaceXs}">${label('لم تُضف ملفات بعد','label')}${label('حتى 100 ملف · 20 MB للملف · 100 MB إجمالي','caption')}</StackPanel></Grid></Border></StackPanel></Border>
 <Border Classes="section"><StackPanel Spacing="{DynamicResource SpaceMd}">${label('الخامات المطلوبة للطلب','heading')}<TextBlock Classes="muted" Text="اختر الخامة وأدخل الكمية. الصرف الفعلي يتم من أمر الإنتاج." HorizontalAlignment="Right"/><Grid ColumnDefinitions="Auto,*,2*" ColumnSpacing="{DynamicResource SpaceSm}"><Button Content="إضافة / تحديث الخامة"/><TextBox Grid.Column="1" PlaceholderText="الكمية"/><TextBox Grid.Column="2" PlaceholderText="ابحث بكود الخامة أو اسمها"/></Grid></StackPanel></Border>`;
 const subtitle=v.id==='1'?'إدارة الطلبات / طلب جديد':v.id==='2'?'مساحة عمل الطلبات':'الطلبات وأوامر الشغل';
 write(path.join(dir,'PreviewScene.axaml'),`<UserControl ${ns} Background="{DynamicResource SurfaceBrush}">
 <Grid ColumnDefinitions="*,Auto" RowDefinitions="Auto,*">
  <Border Grid.ColumnSpan="2" Background="{DynamicResource SurfaceRaisedBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="0,0,0,1" Padding="{DynamicResource InsetMd}"><Grid ColumnDefinitions="Auto,*,Auto" ColumnSpacing="{DynamicResource SpaceMd}"><StackPanel Orientation="Horizontal" Spacing="{DynamicResource SpaceSm}"><Button Content="System" ToolTip.Tip="معاينة المظهر فقط"/><Border Classes="badge" VerticalAlignment="Center"><TextBlock Text="معاينة التصميم"/></Border></StackPanel><TextBlock Grid.Column="1" Classes="caption" Text="${subtitle}" HorizontalAlignment="Right" VerticalAlignment="Center"/><TextBlock Grid.Column="2" Classes="heading" Text="WOOD / ERP"/></Grid></Border>
  <Border Grid.Row="1" Grid.Column="1" Width="{DynamicResource SidebarWidth}" Background="{DynamicResource SidebarBrush}" BorderBrush="{DynamicResource BorderSubtleBrush}" BorderThickness="1,0,0,0" Padding="{DynamicResource InsetSm}"><DockPanel LastChildFill="True"><StackPanel DockPanel.Dock="Bottom" Spacing="{DynamicResource SpaceSm}" Margin="{DynamicResource InsetSm}"><Separator/><TextBlock Classes="caption navLabel" Text="مصنع الخشب والأثاث" HorizontalAlignment="Right"/><Button Classes="nav" Content="AH" ToolTip.Tip="حساب المستخدم"/></StackPanel><StackPanel Spacing="{DynamicResource SpaceSm}"><TextBlock Classes="caption navLabel" Text="مساحة المصنع" Margin="{DynamicResource InsetSm}" HorizontalAlignment="Right"/>${navItems}</StackPanel></DockPanel></Border>
  <Grid Grid.Row="1" RowDefinitions="Auto,Auto,*" Margin="{DynamicResource Inset${v.id==='2'?'Lg':'Md'}}" RowSpacing="{DynamicResource SpaceMd}">
   <Grid ColumnDefinitions="Auto,*"><Button Content="تحديث الطلبات"/><StackPanel Grid.Column="1" Spacing="{DynamicResource SpaceXs}">${label('إنشاء وعرض الطلبات','title')}${label('أنشئ الطلب، أرفق الملفات، ثم راجع أوامر الشغل المرتبطة.','muted')}</StackPanel></Grid>
   <Border Grid.Row="1" Classes="card"><Grid ColumnDefinitions="Auto,*" ColumnSpacing="{DynamicResource SpaceMd}"><TextBlock Text="بحث" Classes="label" VerticalAlignment="Center"/><TextBox Grid.Column="1" PlaceholderText="كود الطلب / اسم الطلب / العميل" HorizontalContentAlignment="Right"/></Grid></Border>
   <TabControl Grid.Row="2" TabStripPlacement="Top"><TabItem Header="إنشاء وعرض الطلبات"><ScrollViewer VerticalScrollBarVisibility="Auto"><StackPanel Spacing="{DynamicResource SpaceMd}" Margin="0,16,0,16">${cards}</StackPanel></ScrollViewer></TabItem><TabItem Header="أوامر الشغل وملف PDF"><TextBlock Text="المحتوى الحالي يُطبق بعد اختيار التصميم"/></TabItem></TabControl>
  </Grid>
 </Grid>
</UserControl>`);
 // Different composition as well as palette: formal document, warm cards, compact desk.
 let scene = fs.readFileSync(path.join(dir,'PreviewScene.axaml'),'utf8');
 scene=scene.replace('<Grid ColumnDefinitions="*,Auto">'+label('بيانات الطلب','heading')+'<Border Grid.Column="1"', '<Grid ColumnDefinitions="Auto,*" ColumnSpacing="{DynamicResource SpaceMd}"><TextBlock Grid.Column="1" Classes="heading" Text="بيانات الطلب" HorizontalAlignment="Right"/><Border Grid.Column="0" HorizontalAlignment="Left"');
 scene=scene.replace('<StackPanel Spacing="{DynamicResource SpaceSm}"><TextBlock Classes="caption navLabel" Text="مساحة المصنع"', '<ScrollViewer VerticalScrollBarVisibility="Auto"><StackPanel Spacing="{DynamicResource SpaceSm}"><TextBlock Classes="caption navLabel" Text="مساحة المصنع"');
 scene=scene.replace(`${navItems}</StackPanel></DockPanel>`,`${navItems}</StackPanel></ScrollViewer></DockPanel>`);
 scene=scene.replace('<TabControl Grid.Row="2"', '<TabControl Grid.Row="2" FontSize="{DynamicResource TypeBody}"');
 if(v.id==='1') {
   scene=scene.replace('<Grid ColumnDefinitions="*,Auto" RowDefinitions="Auto,*">','<Grid ColumnDefinitions="Auto,*" RowDefinitions="Auto,*">');
   scene=scene.replace('Grid.Row="1" Grid.Column="1" Width=', 'Grid.Row="1" Grid.Column="0" Width=');
   scene=scene.replace('<Grid Grid.Row="1" RowDefinitions=', '<Grid Grid.Row="1" Grid.Column="1" RowDefinitions=');
 }
 if(v.id==='3') {
   scene=scene.replaceAll('Spacing="{DynamicResource SpaceMd}"','Spacing="{DynamicResource SpaceSm}"');
   scene=scene.replaceAll('RowSpacing="{DynamicResource SpaceMd}"','RowSpacing="{DynamicResource SpaceSm}"');
 }
 write(path.join(dir,'PreviewScene.axaml'),scene);
 write(path.join(dir,'README.md'),`# ${v.name}\n\n- ${v.summary}\n- Same existing order workflow, navigation destinations and field groups in all options.\n- ${v.id==='1'?'Native-style left navigation with document-like sections.':v.id==='2'?'Arabic-first right navigation and spacious warm cards.':'Arabic-first right navigation with tightly grouped fields and square geometry.'}\n- Light/dark and 1280×800 / 800×600 renders. Compact viewport collapses labels; it is independent of data density.\n- Preview-only controls have no commands and never connect to the API.\n- Placeholder content is explicitly illustrative; no business KPI data is invented.\n`);
}
write(path.join(here,'variants.json'),JSON.stringify(identities,null,2)+'\n');

// WCAG relative luminance; decorative borders are not treated as text.
const lum=hex=>{const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;};
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const checks=[];
for(const [theme,p] of Object.entries(palettes)) {
 for(const fg of ['TextPrimary','TextSecondary']) for(const bg of ['Surface','SurfaceRaised','SurfaceSunken','Sidebar','Selection']) checks.push({theme,fg,bg,ratio:ratio(p[fg],p[bg]),minimum:4.5});
 for(const status of ['Success','Warning','Danger','Info']) checks.push({theme,fg:status,bg:status+'Subtle',ratio:ratio(p[status],p[status+'Subtle']),minimum:4.5});
 checks.push({theme,fg:'OnAccent',bg:'Accent',ratio:ratio(p.OnAccent,p.Accent),minimum:4.5},{theme,fg:'Border',bg:'SurfaceRaised',ratio:ratio(p.Border,p.SurfaceRaised),minimum:3});
 for(const v of identities) checks.push({theme,fg:'OnAccent',bg:v.name,ratio:ratio(p.OnAccent,v.accent[theme==='Dark'?1:0]),minimum:4.5});
}
write(path.join(here,'contrast.json'),JSON.stringify(checks.map(c=>({...c,ratio:+c.ratio.toFixed(2),pass:c.ratio>=c.minimum})),null,2)+'\n');
const docPath=path.join(root,'docs/UI_UX_REDESIGN.md');
if(fs.existsSync(docPath)) {
 const colors='### Palette tokens\n\n| Semantic brush | Light | Dark |\n| --- | --- | --- |\n'+Object.keys(palettes.Light).map(k=>`| ${k} | ${palettes.Light[k]} | ${palettes.Dark[k]} |`).join('\n');
 const contrast='### Measured contrast\n\nRatios use WCAG sRGB relative luminance. These are resource-value checks, not a claim that every final control state has been audited. Raw repeatable results: `tools/UiDesignPreview/contrast.json`.\n\n| Theme | Foreground | Background | Ratio | Minimum |\n| --- | --- | --- | ---: | ---: |\n'+checks.map(c=>`| ${c.theme} | ${c.fg} | ${c.bg} | ${c.ratio.toFixed(2)}:1 | ${c.minimum}:1 |`).join('\n');
 const doc=fs.readFileSync(docPath,'utf8').replace(/<!-- GENERATED_DESIGN_EVIDENCE -->[\s\S]*?(?=\n## Three design directions)/,`<!-- GENERATED_DESIGN_EVIDENCE -->\n\n${colors}\n\n${contrast}\n`);
 write(docPath,doc);
}
console.log(`Generated tokens, components, 3 AXAML variants and ${checks.length} contrast checks.`);
if(checks.some(c=>c.ratio<c.minimum)){console.error(checks.filter(c=>c.ratio<c.minimum));process.exitCode=1;}
