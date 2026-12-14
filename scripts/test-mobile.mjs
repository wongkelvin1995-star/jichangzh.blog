// npm run test:mobile
// 用本机已安装的 Chrome / Edge（无头模式，经 DevTools 协议）在 9 种屏幕宽度下打开代表性页面，检查：
//   页面整体横向溢出、H1 是否超出视口、正文中超出视口的元素（表格容器内的局部滚动除外）、
//   图片是否变形、移动端菜单能否展开、可点击链接的尺寸。结果写入 reports/mobile-test.json。
// 不需要安装任何额外依赖；页面由 dist/ 提供的本地静态服务器加载。
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
if (!existsSync(dist)) throw new Error('请先执行 npm run build');

const WIDTHS = [360, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const PAGES = ['/', '/ranking/', '/ranking/s-plus/', '/providers/', '/providers/lingdongyun/', '/providers/flycat/', '/providers/kexinyun/', '/pricing/', '/compare/', '/risk/', '/risk/archive/2025/', '/risk/cases/letsvpn-2026/', '/topics/stable-nodes/', '/topics/value/', '/topics/cheap/', '/topics/iepl/', '/topics/clients/', '/topics/monthly-plans/', '/articles/iplc-vs-iepl/', '/methodology/', '/author/kelvin/', '/search/'];
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const browserPath = BROWSERS.find((p) => existsSync(p));
if (!browserPath) throw new Error('未找到 Chrome 或 Edge，可设置环境变量 CHROME_PATH');

// ---- 本地静态服务器 ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = join(dist, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- 启动无头浏览器 ----
const profile = mkdtempSync(join(tmpdir(), 'jczh-mobile-'));
const proc = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  const t = setTimeout(() => reject(new Error('浏览器启动超时')), 20000);
  proc.stderr.on('data', (d) => {
    buf += d.toString();
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) { clearTimeout(t); resolve(m[1]); }
  });
});
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); }
  else if (msg.method) for (const w of [...waiters]) if (w.method === msg.method && (!w.sessionId || w.sessionId === msg.sessionId)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(msg.params); }
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
const waitFor = (method, sessionId, ms = 15000) => new Promise((resolve, reject) => { const w = { method, sessionId, resolve }; waiters.push(w); setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); reject(new Error(method + ' 超时')); } }, ms); });

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)).result.value;

const CHECK = `(() => {
  const vw = document.documentElement.clientWidth;
  const out = { scrollW: document.documentElement.scrollWidth, vw, offenders: [], h1: null, distorted: [], smallTargets: 0 };
  const h1 = document.querySelector('h1');
  if (h1) { const r = h1.getBoundingClientRect(); out.h1 = { right: Math.round(r.right), fontSize: getComputedStyle(h1).fontSize, lines: Math.round(r.height / parseFloat(getComputedStyle(h1).lineHeight || 40)) }; }
  const inScroller = (el) => el.closest('.table-wrap');
  for (const el of document.querySelectorAll('main *, header *, footer *, aside *')) {
    if (inScroller(el) || el.closest('.skip') || el.classList.contains('skip')) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.right > vw + 1 && getComputedStyle(el).position !== 'fixed') out.offenders.push((el.tagName + '.' + el.className).slice(0, 60) + ' right=' + Math.round(r.right));
  }
  out.offenders = [...new Set(out.offenders)].slice(0, 8);
  // 元素是否超出自己所在的内容卡片（白色框），表格容器内的局部滚动除外
  out.boxOverflow = [];
  for (const box of document.querySelectorAll('.section, .page-head, .widget, .tile, .st-figure, .feature, .provider-card, .note')) {
    const b = box.getBoundingClientRect();
    if (!b.width) continue;
    for (const el of box.querySelectorAll('*')) {
      if (el.closest('.table-wrap')) continue;
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > b.right + 1 || r.left < b.left - 1)) { out.boxOverflow.push((box.className + ' > ' + el.tagName + '.' + el.className).slice(0, 80) + ' 超出 ' + Math.round(Math.max(r.right - b.right, b.left - r.left)) + 'px'); break; }
    }
  }
  out.boxOverflow = [...new Set(out.boxOverflow)].slice(0, 6);
  // 全站表格不允许横向滚动：表格不得宽于其容器
  out.tableScroll = [];
  for (const w of document.querySelectorAll('.table-wrap')) {
    const t = w.querySelector('table');
    if (!t) continue;
    const over = t.getBoundingClientRect().width - w.getBoundingClientRect().width;
    if (over > 1 || w.scrollWidth > w.clientWidth + 1) out.tableScroll.push((w.getAttribute('aria-label') || t.id || 'table').slice(0, 30) + ' 超出 ' + Math.round(over) + 'px');
  }
  for (const img of document.images) {
    if (!img.complete || !img.naturalWidth) continue;
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const ratioN = img.naturalWidth / img.naturalHeight, ratioR = r.width / r.height;
    if (getComputedStyle(img).objectFit !== 'contain' && Math.abs(ratioN - ratioR) / ratioN > 0.05) out.distorted.push(img.src.split('/').pop());
  }
  if (vw < 821) for (const a of document.querySelectorAll('main a')) { if (a.closest('.table-wrap')) continue; const r = a.getBoundingClientRect(); if (r.width && r.height && r.height < 18) out.smallTargets++; }
  const toggle = document.querySelector('.nav-toggle');
  out.menu = toggle ? getComputedStyle(toggle).display !== 'none' : null;
  return out;
})()`;

const results = [];
let failures = 0;
for (const w of WIDTHS) {
  const mobile = w < 768;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: mobile ? 800 : 900, deviceScaleFactor: 1, mobile }, sessionId);
  for (const path of PAGES) {
    const loaded = waitFor('Page.loadEventFired', sessionId);
    await send('Page.navigate', { url: base + path }, sessionId);
    await loaded.catch(() => {});
    await new Promise((r) => setTimeout(r, 150));
    const c = await evaluate(CHECK);
    const issues = [];
    if (c.scrollW > c.vw + 1) issues.push(`整页横向溢出 ${c.scrollW - c.vw}px`);
    if (c.h1 && c.h1.right > c.vw + 1) issues.push('H1 超出视口');
    if (c.offenders.length) issues.push('超出视口的元素：' + c.offenders.join('；'));
    if (c.boxOverflow.length) issues.push('超出内容卡片：' + c.boxOverflow.join('；'));
    if (c.tableScroll.length) issues.push('表格需要横向滚动：' + c.tableScroll.join('；'));
    if (c.distorted.length) issues.push('图片比例变形：' + c.distorted.join(', '));
    // 移动端菜单：能否展开
    if (w < 821 && path === '/') {
      const opened = await evaluate(`(() => { const d = document.querySelector('.nav-toggle'); if (!d || getComputedStyle(d).display === 'none') return 'no-toggle'; d.open = true; const n = d.querySelector('.main-nav'); const r = n.getBoundingClientRect(); const ok = r.height > 0 && r.right <= document.documentElement.clientWidth + 1; d.open = false; return ok ? 'ok' : 'bad'; })()`);
      if (opened !== 'ok') issues.push('移动端菜单无法正常展开：' + opened);
      c.menuCheck = opened;
    }
    if (issues.length) failures++;
    results.push({ width: w, path, ok: issues.length === 0, issues, h1: c.h1, smallTargets: c.smallTargets, menu: c.menuCheck ?? null });
  }
}
ws.close();
proc.kill();
server.close();
try { rmSync(profile, { recursive: true, force: true }); } catch {}

mkdirSync(join(root, 'reports'), { recursive: true });
const report = { at: new Date().toISOString(), browser: browserPath, widths: WIDTHS, pages: PAGES, checks: results.length, failures, results };
writeFileSync(join(root, 'reports', 'mobile-test.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`test:mobile 浏览器：${browserPath}`);
console.log(`共 ${results.length} 项（${WIDTHS.length} 种宽度 × ${PAGES.length} 页），失败 ${failures} 项`);
for (const r of results.filter((x) => !x.ok).slice(0, 40)) console.log(`  ✗ ${r.width}px ${r.path}：${r.issues.join(' | ')}`);
const h1s = results.filter((r) => r.path === '/' && r.h1).map((r) => `${r.width}px:${r.h1.fontSize}`);
console.log('  首页 H1 字号：' + h1s.join('  '));
process.exitCode = failures ? 1 : 0;
