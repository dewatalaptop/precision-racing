// node tools/foto-ikon.cjs -> assets/menu-mobil.webp: gambar kecil tiap model mobil (latar tembus) untuk pilihan di menu, 4 kolom x 4 baris @ 224x112. Urutan harus sama dengan URUT_MOBIL di js/main.js
const { chromium } = require('C:/Users/DELL/Projects/zamrud-play/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': M[path.extname(q.url.split('?')[0])] || (q.url.includes('.') ? 'application/octet-stream' : 'text/html') }); r.end(b); }));
const ISI = [['ptouring', 'pem', [[0, .44], [5, .42], [10, .43], [15, .42]]], ['touring', 'cat', [['lb', .43], ['agera', .42], ['gt', .43], ['huayra', .43], ['fgt', .42], ['gt3rs', .42], ['f1', .48]]], ['sirkuit', 'warna', [[3, .62], ['buggy', .62], ['monster', .66]]]];
(async () => { await new Promise(r => srv.listen(0, r)); const b = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), out = []; setTimeout(() => process.exit(1), 280000).unref();
  for (const [trek, k, L] of ISI) { const p = await b.newPage({ viewport: { width: 512, height: 256 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('GALAT', e.message)); await p.goto(`http://localhost:${srv.address().port}/?uji=1&trek=${trek}`); await p.waitForFunction(() => window.__G, null, { timeout: 90000 });
    for (const [i, f] of L) out.push(...await p.evaluate(async ([i, f, k, tanah]) => { const G = __G, { CORAK } = await import('./js/mobil.js'); if (typeof i === 'string') i = CORAK.findIndex(c => c.id === i); G.CFG[k] = i; await G.R.siapkan(i); G.setLv(0); G.keMenu(); G.sim(.6); const P = G.P, R = P.R, e = [-.95, .34, 1.15], w = j => P.p[j] + R[j * 3] * e[0] + R[j * 3 + 2] * e[2], y = tanah ? .03 : .012; G.kam.e = [w(0), P.p[1] + e[1], w(2)]; G.kam.t = [P.p[0], P.p[1] + y, P.p[2]]; G.kam.fov = f * .62; G.kam.u = [0, 1, 0]; const c = document.getElementById('gl'); c.width = 1024; c.height = 512; G.R.polos = 1; const o = []; for (const v of [0, 1]) { G.R.gl.clearColor(v, v, v, 1); G.R.gambar(G.kam, [P], 0, 1); o.push(c.toDataURL('image/png').split(',')[1]); } G.R.polos = 0; return o; }, [i, f, k, trek === 'sirkuit'])); await p.close(); }
  fs.writeFileSync(root + '/uji-foto/ikon.json', JSON.stringify(out)); await b.close();
  fs.writeFileSync(root + '/uji-foto/ikon.py', `
import json,base64,io,numpy as np
from PIL import Image
d=[np.asarray(Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB')).astype(float) for x in json.load(open('uji-foto/ikon.json'))]
S=Image.new('RGBA',(896,448),(0,0,0,0))
for i in range(len(d)//2):
    h,p=d[i*2],d[i*2+1]; a=np.clip(1-(p-h).mean(2)/255,0,1); c=np.where(a[...,None]>.02,h/np.maximum(a[...,None],.02),0); c=255*(np.clip(c,0,255)/255)**.78
    
    if i>10: n=(a>.5).sum(1); q=[y for y in range(1,len(n)*6//10) if 0<n[y]<40 and n[:y].any()]; a[:max(q)-3 if q else 0]=0   # mobil off-road: potong bendera & tiang antena (baris sempit di atas atap) supaya mobilnya besar
    t=Image.fromarray(np.dstack([c,a*255]).clip(0,255).astype('uint8'),'RGBA'); x0,y0,x1,y1=t.getbbox(); t=t.crop((x0,y0,x1,y1)); k=min(218/t.width,107/t.height); t=t.resize((round(t.width*k),round(t.height*k)),Image.LANCZOS); S.paste(t,(i%4*224+(224-t.width)//2,i//4*112+109-t.height))
S.save('assets/menu-mobil.webp',quality=76,method=6); z=Image.new('RGB',S.size,'#22252c'); z.paste(S,(0,0),S); z.save('uji-foto/ikon.png')
`); require('child_process').execSync('python uji-foto/ikon.py', { cwd: root }); console.log(fs.statSync(root + '/assets/menu-mobil.webp').size); process.exit(0); })();
