import fs from 'node:fs';
const source=fs.readFileSync('apps/desktop/WoodFactoryErp.Desktop/Resources/Design/Tokens.axaml','utf8');
const luminance=hex=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
const checks=[];
for(const theme of ['Light','Dark']){
 const block=source.match(new RegExp(`<ResourceDictionary x:Key="${theme}">([\\s\\S]*?)</ResourceDictionary>`))[1];
 const colors=Object.fromEntries([...block.matchAll(/<SolidColorBrush x:Key="([^"]+)" Color="(#[A-Fa-f0-9]+)"/g)].map(m=>[m[1],m[2]]));
 const check=(foreground,background,minimum=4.5)=>{const a=luminance(colors[foreground+'Brush']),b=luminance(colors[background+'Brush']);const exact=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);checks.push({theme,foreground,background,ratio:+exact.toFixed(2),minimum,pass:exact>=minimum});};
 for(const foreground of ['TextPrimary','TextSecondary']) for(const background of ['Surface','SurfaceRaised','SurfaceSunken','Sidebar','Selection','HoverOverlay','SuccessSubtle','WarningSubtle','DangerSubtle','InfoSubtle'])check(foreground,background);
 for(const background of ['Surface','SurfaceRaised','Selection','HoverOverlay'])check('Accent',background);
 for(const background of ['Accent','AccentHover','AccentPressed'])check('OnAccent',background);
 for(const status of ['Success','Warning','Danger','Info'])for(const background of [status+'Subtle','Surface','SurfaceRaised','SurfaceSunken'])check(status,background);
 check('Border','SurfaceRaised',3);
 for(const background of ['Surface','SurfaceRaised','Sidebar','Selection'])check('FocusRing',background,3);
}
fs.writeFileSync('tools/UiDesignPreview/contrast-applied.json',JSON.stringify(checks,null,2)+'\n');
console.log(JSON.stringify({checked:checks.length,failed:checks.filter(c=>!c.pass)}));
if(checks.some(c=>!c.pass))process.exitCode=1;
