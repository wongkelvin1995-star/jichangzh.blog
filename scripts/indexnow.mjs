// IndexNow 通知脚本。
// 比较 dist/ 中每个页面“正文内容”的哈希与上次提交时的记录，只提交真正发生变化的 URL。
// 默认只预览（dry run），不发送任何请求；正式部署上线后执行：
//   node scripts/indexnow.mjs --submit
// 提交结果与错误写入 reports/indexnow-log.json；状态写入 data/indexnow-state.json。
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listHtmlPages, parsePage } from './lib/data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jichangzh.blog';
const HOST = 'jichangzh.blog';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const submit = process.argv.includes('--submit');
const stateFile = join(root, 'data', 'indexnow-state.json');
const logFile = join(root, 'reports', 'indexnow-log.json');

const keyFile = readdirSync(join(root, 'public')).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('public/ 下没有 IndexNow 密钥文件');
const key = keyFile.slice(0, -4);
if (readFileSync(join(root, 'public', keyFile), 'utf8').trim() !== key) throw new Error('密钥文件内容与文件名不一致');

const dist = join(root, 'dist');
if (!existsSync(dist)) throw new Error('请先执行 npm run build');

// 只纳入可索引页面；哈希基于标题、描述与 <main> 正文文本，构建时间等变化不算内容更新
const current = {};
for (const { url, file } of listHtmlPages(dist)) {
  const html = readFileSync(file, 'utf8');
  const pg = parsePage(html);
  if (/noindex/i.test(pg.robots || '') || url === '/404.html') continue;
  current[url] = createHash('sha256').update([pg.title, pg.description, pg.mainText].join('\n')).digest('hex').slice(0, 16);
}
const prev = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { pages: {}, submittedAt: null };
const added = Object.keys(current).filter((u) => !(u in prev.pages));
const changed = Object.keys(current).filter((u) => u in prev.pages && prev.pages[u] !== current[u]);
const removed = Object.keys(prev.pages).filter((u) => !(u in current));
const urlList = [...added, ...changed, ...removed].map((u) => SITE + u);

console.log(`新增 ${added.length}，修改 ${changed.length}，删除 ${removed.length}，待提交 ${urlList.length} 个 URL`);
if (!urlList.length) process.exit(0);
if (!submit) {
  console.log('预览模式：未发送请求。站点正式上线、密钥文件可公开访问后，使用 --submit 提交。');
  urlList.slice(0, 20).forEach((u) => console.log('  ' + u));
  process.exit(0);
}

// 上线检查：密钥文件必须能公开访问
const keyUrl = `${SITE}/${key}.txt`;
const keyRes = await fetch(keyUrl).catch((e) => ({ ok: false, status: String(e) }));
if (!keyRes.ok) {
  console.error(`密钥文件无法访问（${keyUrl}，${keyRes.status}），已中止。`);
  process.exit(1);
}

const log = existsSync(logFile) ? JSON.parse(readFileSync(logFile, 'utf8')) : [];
const body = { host: HOST, key, keyLocation: keyUrl, urlList };
let status = 0;
let text = '';
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
    status = res.status;
    text = await res.text();
  } catch (e) {
    status = 0;
    text = String(e);
  }
  // 200/202 成功；400/403/422 是请求本身的问题，重试无意义；429 与网络错误才重试
  if ([200, 202, 400, 403, 422].includes(status)) break;
  await new Promise((r) => setTimeout(r, attempt * 30000));
}
log.push({ at: new Date().toISOString(), status, response: text.slice(0, 500), count: urlList.length, urls: urlList });
mkdirSync(dirname(logFile), { recursive: true });
writeFileSync(logFile, JSON.stringify(log, null, 2) + '\n', 'utf8');
console.log(`IndexNow 响应：${status}`);
if (status === 200 || status === 202) {
  mkdirSync(dirname(stateFile), { recursive: true });
  writeFileSync(stateFile, JSON.stringify({ submittedAt: new Date().toISOString(), pages: current }, null, 2) + '\n', 'utf8');
} else {
  process.exitCode = 1;
}
