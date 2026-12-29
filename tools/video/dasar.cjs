// Dasar perekam video promosi: server lokal + halaman game yang dijalankan gambar demi gambar (bukan waktu nyata), jadi hasilnya mulus 60 fps
const { chromium } = require('C:/Users/DELL/Projects/zamrud-play/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..'), M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
exports.FF = 'C:/Users/DELL/Projects/remotion-studio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
exports.mulai = async (args = []) => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); fs.readFile(u.startsWith('/luar/') ? u.slice(6) : path.join(root, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': M[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1243/chrome-win64/chrome.exe', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force-color-profile=srgb', ...args] }); return { b, U: `http://localhost:${srv.address().port}/`, tutup: async () => { await b.close(); srv.close(); } };
};
exports.game = async (S, { trek, simpan = {}, vp = [540, 960], q = '' }) => {
  const c = await S.b.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1080 / vp[0], hasTouch: true }), p = await c.newPage(); p.on('pageerror', e => console.log('GALAT', trek, e.message)); p.setDefaultTimeout(120000);
  await p.addInitScript(s => { try { if (!localStorage.getItem('laterit.v1')) localStorage.setItem('laterit.v1', JSON.stringify(s)); } catch { } }, { mutu: 'tinggi', suara: false, musik: false, petunjuk: 9, ...simpan });
  await p.goto(`${S.U}?trek=${trek}&uji=1${q}`); await p.waitForFunction(() => window.__G); await p.evaluate(() => document.fonts.ready); return p;
};
