import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
const root = process.cwd();
const output = path.resolve(root,'.preview/output');
const variants = JSON.parse(fs.readFileSync(path.join(root,'tools/UiDesignPreview/variants.json'),'utf8'));
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wood Factory ERP · Design Review</title><style>
*{box-sizing:border-box}body{margin:0;background:#eeefeb;color:#24322f;font:15px/1.5 system-ui,sans-serif}header{padding:32px 4vw 24px;border-bottom:1px solid #ccd4cd;background:#fafaf7}h1{margin:8px 0;font-size:30px;letter-spacing:-.7px}p{margin:6px 0;max-width:900px;color:#52615b}.eyebrow{font-size:12px;letter-spacing:2px;font-weight:700}nav{display:flex;gap:12px;flex-wrap:wrap;margin-top:20px}label{font-size:13px;font-weight:600}select{margin-left:8px;padding:9px 12px;border:1px solid #7e8985;border-radius:6px;background:#fafaf7;color:#24322f}main{padding:24px 4vw;display:grid;gap:28px}article{border:1px solid #ccd4cd;border-radius:10px;overflow:hidden;background:#fafaf7}.caption{padding:20px 24px;display:flex;align-items:start;justify-content:space-between;gap:20px}h2{font-size:20px;margin:0 0 4px}.tag{white-space:nowrap;padding:5px 10px;background:#e3e9e2;border-radius:4px;font-size:12px;font-weight:600}img{display:block;width:100%;height:auto;border-top:1px solid #ccd4cd}.hint{font-size:13px;margin-top:14px}footer{padding:0 4vw 32px;color:#52615b;font-size:13px}a{color:#236454}article a{display:block}button{padding:9px 12px;border-radius:6px;border:1px solid #7e8985;background:#fafaf7;cursor:pointer}
</style><header><span class="eyebrow">WOOD FACTORY ERP / VISUAL DIRECTION</span><h1>One workflow. Three design directions.</h1><p>Real Avalonia 12.1.4 AXAML rendered with desktop Skia. Compare the current order workspace in light/dark and at two window sizes. These are static design previews, with illustrative placeholders and no API connection.</p><nav><label>Theme<select id="theme"><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Viewport<select id="viewport"><option value="wide">Wide · 1280 × 800</option><option value="compact">Compact · 800 × 600</option></select></label><button id="compare">Compare side by side</button></nav><p class="hint">Reply in chat with A, B or C and any adjustments. Existing business workflows stay unchanged. System theme and density preference controls will be implemented after selection.</p></header><main>${variants.map(v=>`<article><div class="caption"><div><h2>${v.name}</h2><p>${v.summary}</p></div><span class="tag">${v.id==='2'?'Suggested direction':'Design alternative'}</span></div><a href="${v.id}/wide-light.png" target="_blank" rel="noreferrer"><img data-variant="${v.id}" src="${v.id}/wide-light.png" alt="${v.name} — current order workspace, light theme, wide viewport"></a></article>`).join('')}</main><footer>Preview scope: shell + order workspace. Other modules, theme persistence, embedded font, keyboard testing and performance certification remain pending. Native desktop rendering replaces unavailable Headless package; no browser HTML is used to draw the ERP screens.</footer><script>
const update=()=>document.querySelectorAll('img').forEach(img=>{const t=document.querySelector('#theme').value,v=document.querySelector('#viewport').value;img.src=img.dataset.variant+'/'+v+'-'+t+'.png';img.parentElement.href=img.src;img.alt=img.alt.split(' — ')[0]+' — '+t+' theme, '+v+' viewport';});document.querySelectorAll('select').forEach(s=>s.addEventListener('change',update));document.querySelector('#compare').addEventListener('click',()=>{const m=document.querySelector('main');m.style.gridTemplateColumns=m.style.gridTemplateColumns?'':'repeat(3,minmax(0,1fr))';});
</script></html>`;
fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'index.html'),html);
const embedded={};
for(const v of variants) for(const viewport of ['wide','compact']) for(const theme of ['light','dark']) {
 const key=`${v.id}/${viewport}-${theme}.png`;
 embedded[key]='data:image/png;base64,'+fs.readFileSync(path.join(output,key)).toString('base64');
}
let standalone=html.replace(/(?:src|href)="([123]\/wide-light\.png)"/g,(match,key)=>match.replace(key,embedded[key]));
standalone=standalone.replace('const update=()=>',`const embedded=${JSON.stringify(embedded)};const update=()=>`);
standalone=standalone.replace("img.src=img.dataset.variant+'/'+v+'-'+t+'.png'","img.src=embedded[img.dataset.variant+'/'+v+'-'+t+'.png']");
fs.writeFileSync(path.join(output,'design-gallery.html'),standalone);
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const relative=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
 const file=path.resolve(output,relative);
 if(!file.startsWith(output+path.sep)){res.writeHead(403).end();return;}
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':file.endsWith('.png')?'image/png':'text/html; charset=utf-8','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
if(process.argv.includes('--export-only'))console.log('Self-contained gallery: '+path.join(output,'design-gallery.html'));
else server.listen(8765,'127.0.0.1',()=>console.log('Design gallery: http://localhost:8765'));
