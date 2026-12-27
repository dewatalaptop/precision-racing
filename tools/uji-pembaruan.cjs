// Uji pembaruan: pasang versi lama (folder argv[2]) dengan max-age 600 seperti GitHub Pages, ganti ke folder ini, refresh SEKALI
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('C:/Users/DELL/Projects/zamrud-play/node_modules/playwright');
let akar = path.resolve(process.argv[2]); const baru = path.resolve(__dirname, '..'), J = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
(async () => {
  const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(akar, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } const d = fs.readFileSync(f), tag = '"' + require('crypto').createHash('md5').update(d).digest('hex') + '"', h = { 'cache-control': 'max-age=600', etag: tag, 'content-type': J[f.split('.').pop()] || 'application/octet-stream' }; if (q.headers['if-none-match'] === tag) { r.writeHead(304, h); return r.end(); } r.writeHead(200, h); r.end(d); }).listen(8977);
  const U = 'http://dewatalaptop.test:8977/', b = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--host-resolver-rules=MAP dewatalaptop.test 127.0.0.1', '--unsafely-treat-insecure-origin-as-secure=' + U.slice(0, -1)] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await c.newPage(); let muat = 0, kode = 1; p.on('load', () => muat++); p.on('pageerror', e => console.log('galat', e.message));
  try {
    await p.goto(U); await p.waitForSelector('#menu.on', { timeout: 60000 }); await p.waitForFunction(async () => (await caches.keys()).length && navigator.serviceWorker.controller); await p.waitForTimeout(1500);
    const v = () => p.evaluate(() => document.getElementById('versi')?.textContent || 'lama').catch(() => '?'); console.log('sebelum:', await v(), await p.evaluate(() => caches.keys()));
    akar = baru; muat = 0; await p.reload(); await p.waitForFunction(() => /Versi/.test(document.getElementById('versi')?.textContent) && document.querySelector('#menu.on'), null, { timeout: 60000 }); const t = await v(); await p.waitForTimeout(18000); const m = muat; await p.waitForTimeout(15000);
    console.log('sesudah satu refresh:', t, await p.evaluate(() => caches.keys()), 'jumlah muat', muat); kode = muat === m && muat <= 3 ? 0 : 1; console.log(kode ? 'GAGAL muat berulang' : 'LULUS');
  } catch (e) { console.log('GAGAL', e.message.split('\n')[0]); } await b.close(); s.close(); process.exit(kode);
})();
