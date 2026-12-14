// npm run audit:keywords —— 关键词与资料完整度的全面检查（只检查、不修改）。
// 检查项：
//   A. 每个可索引页面的主关键词是否出现在 Title / H1 / Description / 开头段落；标题、H1、描述长度；“暂无资料”数量；站内入链数
//   B. 关键词互争：主关键词出现在其他页面的 Title 或 H1；标题过于相似；精确锚文本指向非归属页
//   C. 候选关键词覆盖：300 个候选词在目标页面上是否出现
//   D. 品牌资料完整度：缺失字段、标志、优惠码折扣、英文名、测试记录
// 结果写入 reports/SEO-FULL-CHECK.md 与 reports/audit-keywords.json。
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, loadProviders } from './lib/data.mjs';
import { loadSite, parseCsvLine } from './lib/audits.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = loadSite(root);
const reg = readJson(join(root, 'src', 'data', 'seo', 'pages.json'));
const plan = readJson(join(root, 'src', 'data', 'seo', 'articles-plan.json'));
const ps = loadProviders(root);
const N = ps.length;
const norm = (s) => (s || '').replace(/\s+/g, '').toLowerCase();
const has = (hay, kw) => norm(hay).includes(norm(kw));
// 近似匹配：中文搜索按词切分，关键词不必逐字连续出现。计算关键词去掉疑问虚词后的二元组有多少出现在文本中。
const STOP = /(是什么意思|是什么|有哪些|怎么样|怎么|哪个|哪家|多少|为什么|吗|呢|的|和|与|及)/g;
const grams = (s) => { const x = norm(s).replace(STOP, ' '); const out = []; for (const part of x.split(' ')) { if (part.length === 1) out.push(part); for (let i = 0; i < part.length - 1; i++) out.push(part.slice(i, i + 2)); } return out; };
const coverage = (hay, kw) => { if (has(hay, kw)) return 1; const g = grams(kw); if (!g.length) return 0; const h = norm(hay); return g.filter((x) => h.includes(x)).length / g.length; };
const NEAR = 0.75;
const grade = (hay, kw) => { const c = coverage(hay, kw); return c === 1 ? '精确' : c >= NEAR ? '近似' : '缺'; };
const BRAND = '机场综合';
// 显示宽度：中日韩字符与全角符号记 2，其余记 1（Bing 标题约 600px，约等于 60–70 个单位）
const width = (s) => [...(s || '')].reduce((n, c) => n + (/[　-鿿＀-￯]/.test(c) ? 2 : 1), 0);
const fill = (s) => (s || '').replaceAll('{N}', String(N));

// ---- 每个可索引页面的主关键词 ----
const kwOf = new Map();
for (const p of reg.filter((x) => x.index && x.keyword)) kwOf.set(p.url, { kw: p.keyword, aux: p.aux, type: p.type });
// 文章以 frontmatter 的 keyword 为准（文章计划只作后备）
const artDir = join(root, 'src', 'content', 'articles');
for (const f of readdirSync(artDir).filter((x) => x.endsWith('.md'))) {
  const fm = readFileSync(join(artDir, f), 'utf8').match(/^---[\s\S]*?\nkeyword:\s*"?([^"\n]+)"?/);
  if (fm) kwOf.set(`/articles/${f.replace(/\.md$/, '')}/`, { kw: fm[1].trim(), aux: [], type: 'article' });
}
for (const a of plan.filter((x) => x.decision === 'publish')) if (!kwOf.has(`/articles/${a.slug}/`)) kwOf.set(`/articles/${a.slug}/`, { kw: a.keyword, aux: [], type: 'article' });
for (const p of ps) kwOf.set(`/providers/${p.slug}/`, { kw: `${p.name}机场`, aux: [p.name, `${p.name}套餐`], type: 'provider' });
// 风险事件档案：以品牌名为主关键词（名称中括号前的部分）
const risk = readJson(join(root, 'src', 'data', 'risk', 'records.json'));
for (const r of (risk.records || risk).filter((x) => x.evidence === 'E1')) {
  kwOf.set(`/risk/cases/${r.id}/`, { kw: r.name.split(/[（(\s]/)[0], aux: [], type: 'case' });
}

// 站内入链（只统计 <main> 正文中的链接，不含导航与页脚）
const inbound = new Map();
for (const pg of site.pages) {
  const main = pg.html.match(/<main[\s\S]*?<\/main>/i)?.[0] || '';
  for (const m of main.matchAll(/<a\s[^>]*href=["'](\/[^"'#?]*)/g)) {
    if (m[1] === pg.url) continue;
    if (!inbound.has(m[1])) inbound.set(m[1], new Set());
    inbound.get(m[1]).add(pg.url);
  }
}

// ---- A. 页面级检查 ----
const rows = [];
for (const pg of site.indexable) {
  const k = kwOf.get(pg.url);
  const h1 = pg.h1[0] || '';
  const main = pg.mainText;
  const iH1 = main.indexOf(h1);
  const intro = iH1 >= 0 ? main.slice(iH1 + h1.length, iH1 + h1.length + 260) : main.slice(0, 260);
  const kwCount = k ? (norm(main).match(new RegExp(norm(k.kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length : 0;
  const naCount = (main.match(/暂无资料|未注明|待核实|暂无相关资料/g) || []).length;
  const r = {
    url: pg.url,
    type: k?.type ?? 'other',
    keyword: k?.kw ?? '',
    title: pg.title,
    titleWidth: width(pg.title),
    h1,
    h1Len: [...h1].length,
    descLen: [...(pg.description || '')].length,
    inTitle: k ? grade(pg.title, k.kw) : null,
    inH1: k ? grade(h1, k.kw) : null,
    inDesc: k ? grade(pg.description, k.kw) : null,
    inIntro: k ? grade(intro, k.kw) : null,
    intro: intro.slice(0, 120),
    kwCount,
    naCount,
    inbound: inbound.get(pg.url)?.size ?? 0,
    mainLen: [...main.replace(/\s/g, '')].length,
    issues: [],
  };
  const navPage = r.type === 'trust' || ['/risk/updates/', '/risk/corrections/'].includes(pg.url); // 导航型页面，不以排名为目标
  if (!k) r.issues.push('没有登记主关键词');
  else if (!navPage) {
    if (r.inTitle === '缺') r.issues.push('主关键词不在 Title');
    if (r.inH1 === '缺') r.issues.push('主关键词不在 H1');
    if (r.inDesc === '缺') r.issues.push('主关键词不在描述');
    if (r.inIntro === '缺' && r.type !== 'provider') r.issues.push('主关键词不在开头段落');
    if (coverage(main, k.kw) < NEAR) r.issues.push('正文中没有出现主关键词');
  }
  if (r.titleWidth > 70) r.issues.push(`Title 偏长（宽度 ${r.titleWidth}，搜索结果中可能被截断）`);
  if (r.h1Len > 40) r.issues.push(`H1 偏长（${r.h1Len} 字）`);
  if (r.descLen < 60) r.issues.push(`描述偏短（${r.descLen} 字）`);
  if (r.descLen > 160) r.issues.push(`描述偏长（${r.descLen} 字）`);
  if (r.inbound < 2 && pg.url !== '/') r.issues.push(`正文入链少（${r.inbound} 个页面）`);
  if (r.mainLen < 800 && !['/contact/', '/privacy/', '/changelog/', '/risk/updates/', '/risk/corrections/'].includes(pg.url)) r.issues.push(`正文偏短（${r.mainLen} 字）`);
  rows.push(r);
}

// ---- B. 关键词互争 ----
const conflicts = [];
for (const [url, k] of kwOf) {
  if (k.type === 'provider' || k.kw === BRAND) continue; // 站名出现在所有标题后缀，不算互争
  for (const pg of site.indexable) {
    if (pg.url === url) continue;
    const inT = has(pg.title, k.kw);
    const inH = has(pg.h1[0], k.kw);
    if (!inT && !inH) continue;
    // 品牌档案标题中的“品牌名 + 机场”与通用词不冲突；只统计非品牌页
    if (pg.url.startsWith('/providers/') && pg.url !== '/providers/') continue;
    conflicts.push({ keyword: k.kw, owner: url, other: pg.url, where: [inT && 'Title', inH && 'H1'].filter(Boolean).join(' + '), otherTitle: pg.title, otherH1: pg.h1[0] });
  }
}
// 标题两两相似度（字符二元组 Jaccard）
const bigr = (s) => { const x = norm(s).replace(/-机场综合$/, ''); const set = new Set(); for (let i = 0; i < x.length - 1; i++) set.add(x.slice(i, i + 2)); return set; };
const sim = [];
const titled = site.indexable.filter((p) => !p.url.startsWith('/providers/') || p.url === '/providers/');
for (let i = 0; i < titled.length; i++)
  for (let j = i + 1; j < titled.length; j++) {
    const a = bigr(titled[i].title), b = bigr(titled[j].title);
    let inter = 0;
    for (const x of a) if (b.has(x)) inter++;
    const jac = inter / (a.size + b.size - inter || 1);
    if (jac >= 0.3) sim.push({ a: titled[i].url, b: titled[j].url, jac: +jac.toFixed(2), ta: titled[i].title, tb: titled[j].title });
  }
sim.sort((x, y) => y.jac - x.jac);
// 精确锚文本：链接文字恰好等于某页主关键词，却指向别的页面
const anchorMis = [];
const kwToUrl = new Map([...kwOf].filter(([, k]) => k.type !== 'provider').map(([u, k]) => [norm(k.kw), u]));
for (const pg of site.pages) {
  const main = pg.html.match(/<main[\s\S]*?<\/main>/i)?.[0] || '';
  for (const m of main.matchAll(/<a\s[^>]*href=["'](\/[^"'#?]*)[^>]*>([\s\S]*?)<\/a>/g)) {
    const text = norm(m[2].replace(/<[^>]+>/g, ''));
    const owner = kwToUrl.get(text);
    if (owner && owner !== m[1]) anchorMis.push({ page: pg.url, text: m[2].replace(/<[^>]+>/g, '').trim(), to: m[1], owner });
  }
}

// ---- C. 候选关键词覆盖 ----
const csv = readFileSync(join(root, 'src', 'data', 'seo', 'keyword-clusters.csv'), 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/).slice(1).map(parseCsvLine);
const uncovered = [];
const weak = [];
for (const c of csv) {
  const [kw, cluster, , target, role] = c;
  const pg = site.byUrl.get(target);
  if (!pg) { uncovered.push({ kw, cluster, target, role, reason: '目标页不存在' }); continue; }
  const tCov = Math.max(coverage(pg.title, kw), coverage(pg.h1[0], kw));
  const bCov = Math.max(coverage(pg.mainText, kw), coverage(pg.description, kw));
  if (Math.max(tCov, bCov) < 0.5) uncovered.push({ kw, cluster, target, role, cov: +bCov.toFixed(2), reason: '目标页几乎没有涉及该词' });
  else if (role === '主词' && tCov < NEAR && !/^机场综合/.test(kw)) weak.push({ kw, target, reason: '主词未进入 Title / H1（含近似）' });
}

// ---- D. 品牌资料完整度 ----
const logos = readJson(join(root, 'src', 'data', 'brand-logos.json')).logos;
const brandGaps = ps.map((p) => ({
  rank: p.sourceOrder,
  name: p.name,
  slug: p.slug,
  level: p.dataStatus.level,
  missing: p.missingFields,
  noLogo: !logos[p.slug],
  noCouponDiscount: !!(p.coupon && !p.coupon.discount),
  noCouponScope: !!(p.coupon && !p.coupon.appliesTo),
  noNameEn: !p.nameEn,
  noTests: p.testRecords.length === 0,
})).filter((b) => b.missing.length || b.noLogo || b.noCouponDiscount || b.noCouponScope || b.noTests);

// ---- 输出 ----
const out = { at: new Date().toISOString(), pages: rows, conflicts, titleSimilarity: sim.slice(0, 30), anchorMismatch: anchorMis, uncovered, weak, brandGaps };
writeFileSync(join(root, 'reports', 'audit-keywords.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');

const L = [];
const push = (s = '') => L.push(s);
push('# 全站 SEO 全面检查（关键词与资料完整度）');
push('');
push(`> 由 \`npm run audit:keywords\` 生成于 ${new Date().toISOString().slice(0, 10)}。检查对象：${site.indexable.length} 个可索引页面、${csv.length} 个候选关键词、${N} 家品牌资料。只检查，不修改。`);
push('');
const withIssues = rows.filter((r) => r.issues.length);
push('## 汇总');
push('');
push(`- 页面级提示：${withIssues.length} 个页面共 ${withIssues.reduce((n, r) => n + r.issues.length, 0)} 条`);
push(`- 主关键词出现在其他页面 Title/H1 的情况：${conflicts.length} 处`);
push(`- 标题相似度 ≥ 0.30 的页面对：${sim.length} 对`);
push(`- 精确锚文本指向非归属页：${anchorMis.length} 处`);
push(`- 候选关键词在目标页未出现：${uncovered.length} 个；主词未进入标题：${weak.length} 个`);
push(`- 品牌资料有缺口：${brandGaps.length} 家`);
push('');
push('## A. 页面级检查（只列出有提示的页面）');
push('');
push('| 页面 | 主关键词 | 提示 |');
push('|---|---|---|');
for (const r of withIssues) push(`| ${r.url} | ${r.keyword || '—'} | ${r.issues.join('；')} |`);
push('');
push('## B1. 主关键词出现在其他页面的 Title / H1');
push('');
push('| 关键词 | 归属页 | 同时出现在 | 位置 | 对方标题 |');
push('|---|---|---|---|---|');
for (const c of conflicts) push(`| ${c.keyword} | ${c.owner} | ${c.other} | ${c.where} | ${c.otherTitle} |`);
push('');
push('## B2. 标题相似度最高的页面对');
push('');
push('| 相似度 | 页面 A | 页面 B |');
push('|---|---|---|');
for (const s of sim.slice(0, 15)) push(`| ${s.jac} | ${s.a}：${s.ta} | ${s.b}：${s.tb} |`);
push('');
push('## B3. 精确锚文本指向非归属页');
push('');
if (!anchorMis.length) push('无。');
for (const a of anchorMis) push(`- ${a.page}：“${a.text}” → ${a.to}（该词归属 ${a.owner}）`);
push('');
push('## C. 候选关键词覆盖');
push('');
push('| 关键词 | 词簇 | 目标页 | 角色 | 原因 |');
push('|---|---|---|---|---|');
for (const u of uncovered) push(`| ${u.kw} | ${u.cluster} | ${u.target} | ${u.role} | ${u.reason} |`);
for (const w of weak) push(`| ${w.kw} | — | ${w.target} | 主词 | ${w.reason} |`);
push('');
push('## D. 品牌资料缺口');
push('');
push('| 排名 | 品牌 | 资料状态 | 缺失字段 | 其他缺口 |');
push('|---|---|---|---|---|');
for (const b of brandGaps) {
  const other = [b.noLogo && '无标志', b.noCouponDiscount && '优惠码未注明折扣', b.noCouponScope && '优惠码未注明适用范围', b.noTests && '无测试记录'].filter(Boolean).join('、');
  push(`| ${String(b.rank).padStart(2, '0')} | ${b.name} | ${b.level} | ${b.missing.join('、') || '—'} | ${other || '—'} |`);
}
writeFileSync(join(root, 'reports', 'SEO-FULL-CHECK.md'), L.join('\n') + '\n', 'utf8');
console.log(`页面提示 ${withIssues.length} 页 / 互争 ${conflicts.length} / 相似标题 ${sim.length} / 锚文本 ${anchorMis.length} / 未覆盖 ${uncovered.length} / 主词未进标题 ${weak.length} / 品牌缺口 ${brandGaps.length}`);
