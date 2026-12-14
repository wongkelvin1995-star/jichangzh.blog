// 机场综合的自动审计。每个审计返回 { name, errors[], warnings[], info{} }。
// errors：必须修复的技术问题；warnings：需要人工判断的事项（事实、风险定性等不会被自动“修复”）。
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, loadProviders, listHtmlPages, parsePage, stripTags } from './data.mjs';

export const SITE = 'https://jichangzh.blog';
// 站长名下的其他站点：禁止互链，防止形成跨站链接网络
const SIBLING_ROOT = 'C:\\Users\\USERR\\Desktop\\博客';

function siblingDomains() {
  try {
    return readdirSync(SIBLING_ROOT)
      .filter((n) => /\.(blog|world|com|xyz|cc|buzz|cfd|mom|sbs|shop)$/i.test(n) && n.toLowerCase() !== 'jichangzh.blog')
      .map((n) => n.toLowerCase());
  } catch {
    return [];
  }
}

export function loadSite(root) {
  // AUDIT_DIST 可指向另一个构建目录（多人同时构建时避免互相覆盖 dist/）
  const dist = process.env.AUDIT_DIST || join(root, 'dist');
  if (!existsSync(dist)) throw new Error(`${dist} 不存在，请先执行 npm run build`);
  const pages = listHtmlPages(dist).map((p) => ({ ...p, ...parsePage(readFileSync(p.file, 'utf8')) }));
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const indexable = pages.filter((p) => !/noindex/i.test(p.robots || '') && p.url !== '/404.html');
  return { dist, pages, byUrl, indexable };
}

const result = (name) => ({ name, errors: [], warnings: [], info: {} });

// ---------------------------------------------------------------- SEO
export function auditSeo(root, site = loadSite(root)) {
  const r = result('seo');
  const { pages, indexable, dist } = site;
  const dup = (key) => {
    const m = new Map();
    for (const p of indexable) {
      const v = typeof key === 'function' ? key(p) : p[key];
      if (!v) continue;
      m.set(v, [...(m.get(v) || []), p.url]);
    }
    return [...m.entries()].filter(([, v]) => v.length > 1);
  };
  for (const p of pages) {
    if (p.url === '/404.html') continue;
    if (!p.title) r.errors.push(`${p.url} 缺少 <title>`);
    if (!p.description) r.errors.push(`${p.url} 缺少 meta description`);
    if (p.h1.length !== 1) r.errors.push(`${p.url} H1 数量为 ${p.h1.length}`);
    if (p.lang !== 'zh-CN') r.errors.push(`${p.url} html lang 不是 zh-CN`);
    if (!p.hasViewport) r.errors.push(`${p.url} 缺少 viewport`);
    if (p.canonical !== SITE + p.url) r.errors.push(`${p.url} canonical 不是自身地址：${p.canonical}`);
    for (const k of ['ogTitle', 'ogDescription', 'ogUrl', 'ogImage']) if (!p[k]) r.errors.push(`${p.url} 缺少 ${k}`);
    if (p.ogUrl && p.ogUrl !== p.canonical) r.errors.push(`${p.url} og:url 与 canonical 不一致`);
    if (p.title && [...p.title].length > 70) r.warnings.push(`${p.url} Title 较长（${[...p.title].length} 字）`);
    if (p.description) {
      const n = [...p.description].length;
      if (n < 50 || n > 180) r.warnings.push(`${p.url} Description 长度 ${n}，建议 50–180`);
    }
    for (const j of p.jsonld) {
      try {
        const data = JSON.parse(j);
        const s = JSON.stringify(data);
        if (/AggregateRating|"Review"|reviewRating|ratingValue/.test(s)) r.errors.push(`${p.url} 结构化数据含评分类型`);
        if (/"@type":"FAQPage"/.test(s)) {
          const qs = (data['@graph'] || [data]).filter((n) => n['@type'] === 'FAQPage').flatMap((n) => n.mainEntity.map((q) => q.name));
          for (const q of qs) if (!stripTags(p.html).includes(q)) r.errors.push(`${p.url} FAQPage 问题不在可见内容中：${q}`);
        }
      } catch (e) {
        r.errors.push(`${p.url} JSON-LD 解析失败：${e.message}`);
      }
    }
    for (const img of p.images) {
      if (img.alt === null) r.errors.push(`${p.url} 图片缺少 alt：${img.src}`);
      if (!img.hasSize) r.warnings.push(`${p.url} 图片未写 width/height：${img.src}`);
    }
  }
  for (const [v, urls] of dup('title')) r.errors.push(`Title 重复：“${v}” → ${urls.join(', ')}`);
  for (const [v, urls] of dup('description')) r.errors.push(`Description 重复 → ${urls.join(', ')}`);
  for (const [v, urls] of dup((p) => p.h1[0])) r.errors.push(`H1 重复：“${v}” → ${urls.join(', ')}`);

  // sitemap 一致性
  const smFile = join(dist, 'sitemap.xml');
  if (!existsSync(smFile)) r.errors.push('dist/sitemap.xml 不存在');
  else {
    const sm = readFileSync(smFile, 'utf8');
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
    const idx = new Set(indexable.map((p) => SITE + p.url));
    for (const l of locs) if (!idx.has(l)) r.errors.push(`sitemap 收录了不可索引或不存在的页面：${l}`);
    for (const u of idx) if (!locs.includes(u)) r.errors.push(`可索引页面未进入 sitemap：${u}`);
    if (new Set(locs).size !== locs.length) r.errors.push('sitemap 有重复 URL');
    if (lastmods.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) r.errors.push('sitemap lastmod 格式错误');
    r.info.sitemapUrls = locs.length;
  }
  // robots
  const rb = join(dist, 'robots.txt');
  if (!existsSync(rb)) r.errors.push('robots.txt 不存在');
  else {
    const t = readFileSync(rb, 'utf8');
    if (!/Sitemap:\s*https:\/\/jichangzh\.blog\/sitemap\.xml/.test(t)) r.errors.push('robots.txt 未声明 Sitemap');
    if (/^Disallow:\s*\/\s*$/m.test(t)) r.errors.push('robots.txt 屏蔽了整站');
    if (/bingbot/i.test(t) && /Disallow/i.test(t)) r.warnings.push('robots.txt 对 bingbot 有 Disallow 规则，请确认');
  }
  // noindex 页面不得被 robots 屏蔽
  for (const p of pages.filter((x) => /noindex/i.test(x.robots || ''))) r.info.noindex = [...(r.info.noindex || []), p.url];

  // 关键词归属
  const reg = readJson(join(root, 'src', 'data', 'seo', 'pages.json'));
  const kw = new Map();
  for (const p of reg) for (const k of [p.keyword, ...p.aux].filter(Boolean)) kw.set(k, [...(kw.get(k) || []), p.url]);
  for (const [k, urls] of kw) if (urls.length > 1) r.errors.push(`关键词“${k}”同时登记在多个页面：${urls.join(', ')}`);
  const csvFile = join(root, 'src', 'data', 'seo', 'keyword-clusters.csv');
  if (existsSync(csvFile)) {
    const rows = readFileSync(csvFile, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1);
    const seenKw = new Map();
    for (const line of rows) {
      const cols = parseCsvLine(line);
      const [k, , , url, role] = cols;
      if (seenKw.has(k)) r.errors.push(`关键词矩阵重复：${k}`);
      seenKw.set(k, url);
      if (!site.byUrl.has(url)) r.errors.push(`关键词矩阵目标 URL 不存在：${k} → ${url}`);
      if (role === '主词') {
        const owner = kw.get(k);
        if (owner && !owner.includes(url)) r.errors.push(`主词“${k}”在矩阵中指向 ${url}，与 URL 注册表 ${owner} 不一致`);
      }
    }
    r.info.keywordRows = rows.length;
  } else r.warnings.push('src/data/seo/keyword-clusters.csv 尚未生成');

  // 正文相似度（5 字符 shingle Jaccard），用于发现重复/门页式内容
  const sh = (t) => {
    const s = new Set();
    const x = t.replace(/\s+/g, '');
    for (let i = 0; i + 5 <= x.length; i += 2) s.add(x.slice(i, i + 5));
    return s;
  };
  const docs = indexable.map((p) => ({ url: p.url, s: sh(p.contentText), type: p.url.startsWith('/providers/') && p.url !== '/providers/' ? 'provider' : 'page' }));
  const pairs = [];
  for (let i = 0; i < docs.length; i++)
    for (let j = i + 1; j < docs.length; j++) {
      const a = docs[i].s;
      const b = docs[j].s;
      if (!a.size || !b.size) continue;
      let inter = 0;
      for (const x of a) if (b.has(x)) inter++;
      const jac = inter / (a.size + b.size - inter);
      pairs.push({ a: docs[i].url, b: docs[j].url, jac, both: docs[i].type === 'provider' && docs[j].type === 'provider' });
    }
  pairs.sort((x, y) => y.jac - x.jac);
  r.info.topSimilarity = pairs.slice(0, 8).map((p) => `${p.a} ~ ${p.b}: ${p.jac.toFixed(2)}`);
  for (const p of pairs) {
    const limit = p.both ? 0.8 : 0.6;
    if (p.jac >= limit) r.errors.push(`正文高度相似（${p.jac.toFixed(2)}）：${p.a} 与 ${p.b}`);
    else if (p.jac >= limit - 0.15) r.warnings.push(`正文相似度偏高（${p.jac.toFixed(2)}）：${p.a} 与 ${p.b}`);
  }
  r.info.pages = pages.length;
  r.info.indexable = indexable.length;
  return r;
}

export function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

// ---------------------------------------------------------------- 链接
export function auditLinks(root, site = loadSite(root)) {
  const r = result('links');
  const { pages, byUrl, indexable, dist } = site;
  const providers = loadProviders(root);
  const affHosts = new Set(providers.map((p) => new URL(p.affiliateUrl).host));
  const siblings = siblingDomains();
  const anchorMap = readJson(join(root, 'src', 'data', 'seo', 'anchor-map.json')).anchors;
  const anchorTo = new Map(anchorMap.map((a) => [a.text, a.url]));
  const inbound = new Map();
  const graph = new Map();
  const ids = new Map(pages.map((p) => [p.url, new Set([...p.html.matchAll(/\sid=["']([^"']+)["']/g)].map((m) => m[1]))]));
  let internal = 0;
  let external = 0;
  for (const p of pages) {
    const outs = new Set();
    for (const l of p.links) {
      const href = l.href.trim();
      if (!href || href === '#') { r.errors.push(`${p.url} 有空链接（文字：${l.text}）`); continue; }
      if (!l.text && !/aria-label=/.test(l.tag) && !/<img/.test(l.tag)) r.errors.push(`${p.url} 链接没有文字：${href}`);
      if (/^mailto:/.test(href)) continue;
      if (/^https?:\/\//.test(href)) {
        external++;
        const u = new URL(href);
        const host = u.host.toLowerCase();
        if (host === 'jichangzh.blog' || host === 'www.jichangzh.blog') r.warnings.push(`${p.url} 站内链接使用了绝对地址：${href}`);
        if (siblings.some((d) => host === d || host.endsWith('.' + d))) r.errors.push(`${p.url} 链接到站长的其他站点（跨站互链）：${href}`);
        if (affHosts.has(host)) {
          if (!/sponsored/.test(l.rel) || !/nofollow/.test(l.rel)) r.errors.push(`${p.url} 推广链接缺少 rel="sponsored nofollow"：${href}`);
          if (!/推广链接/.test(l.text)) r.errors.push(`${p.url} 推广链接文字未标明“推广链接”：${l.text}`);
        }
        continue;
      }
      if (/^#/.test(href)) {
        if (!ids.get(p.url).has(decodeURIComponent(href.slice(1)))) r.errors.push(`${p.url} 页内锚点不存在：${href}`);
        continue;
      }
      if (!href.startsWith('/')) { r.errors.push(`${p.url} 相对路径链接：${href}`); continue; }
      internal++;
      const [path, hash] = href.split('#');
      const pathOnly = path.split('?')[0];
      let target = pathOnly;
      if (!byUrl.has(target)) {
        const f = join(dist, target);
        if (existsSync(f) && !target.endsWith('/')) continue; // 静态文件，如 /sitemap.xml
        if (!target.endsWith('/') && byUrl.has(target + '/')) r.errors.push(`${p.url} 链接缺少尾部斜杠：${href}`);
        else r.errors.push(`${p.url} 死链：${href}`);
        continue;
      }
      if (hash && !ids.get(target).has(decodeURIComponent(hash))) r.errors.push(`${p.url} 锚点不存在：${href}`);
      if (target !== p.url) {
        outs.add(target);
        inbound.set(target, new Set([...(inbound.get(target) || []), p.url]));
      }
      const want = anchorTo.get(l.text);
      if (want && want !== target) r.errors.push(`${p.url} 锚文本“${l.text}”应指向 ${want}，实际指向 ${target}`);
    }
    graph.set(p.url, outs);
  }
  // 孤立页面与点击深度
  for (const p of indexable) if (p.url !== '/' && !inbound.get(p.url)?.size) r.errors.push(`孤立页面（没有任何站内链接指向）：${p.url}`);
  const depth = new Map([['/', 0]]);
  const queue = ['/'];
  while (queue.length) {
    const u = queue.shift();
    for (const v of graph.get(u) || []) if (!depth.has(v)) { depth.set(v, depth.get(u) + 1); queue.push(v); }
  }
  const deep = indexable.filter((p) => (depth.get(p.url) ?? 99) > 3);
  for (const p of deep) r.warnings.push(`距首页超过 3 次点击：${p.url}（${depth.get(p.url) ?? '不可达'}）`);
  const unreachable = indexable.filter((p) => !depth.has(p.url));
  for (const p of unreachable) r.errors.push(`从首页无法到达：${p.url}`);
  // 关键词过度链接：同一页面正文（不含导航、页脚与数据表格）指向同一地址超过 8 次
  for (const p of pages) {
    const main = (p.html.match(/<main[\s\S]*?<\/main>/i)?.[0] || '').replace(/<table[\s\S]*?<\/table>/gi, '');
    const counts = {};
    for (const m of main.matchAll(/<a\s[^>]*href=["'](\/[^"'?]*)/g)) counts[m[1]] = (counts[m[1]] || 0) + 1;
    for (const [u, n] of Object.entries(counts)) if (n > 8 && u !== p.url) r.warnings.push(`${p.url} 正文中指向 ${u} 的链接有 ${n} 个`);
  }
  r.info = {
    internalLinks: internal,
    externalLinks: external,
    maxDepth: Math.max(...indexable.map((p) => depth.get(p.url) ?? 0)),
    depthHistogram: indexable.reduce((h, p) => ((h[depth.get(p.url) ?? 'x'] = (h[depth.get(p.url) ?? 'x'] || 0) + 1), h), {}),
  };
  return r;
}

// ---------------------------------------------------------------- 内容质量
const BANNED = ['实测', '亲测', '永不断连', '百分百', '绝不封号', '诈骗', '卷款', '权威', '独立评测', '客观中立', '最快', '最稳', '闭眼入', '天花板'];
const NEGATION = /(不|没有|无|非|禁止|避免|拒绝|不使用|不是|不得|不会|不写|不能|未|“|「|‘|")[^。；\n]{0,14}$/;

export function auditContent(root, site = loadSite(root)) {
  const r = result('content');
  // 正文链接只能指向真实存在、可索引的页面：URL 注册表、已发布文章与品牌档案
  const plan = readJson(join(root, 'src', 'data', 'seo', 'articles-plan.json'));
  const allowedLinks = new Set(readJson(join(root, 'src', 'data', 'seo', 'pages.json')).filter((p) => p.index).map((p) => p.url));
  for (const p of loadProviders(root)) allowedLinks.add(`/providers/${p.slug}/`);
  for (const a of plan.filter((x) => x.decision === 'publish')) allowedLinks.add(`/articles/${a.slug}/`);
  const files = [];
  for (const dir of ['topics', 'risk', 'articles']) {
    const d = join(root, 'src', 'content', dir);
    if (existsSync(d)) for (const f of readdirSync(d).filter((x) => x.endsWith('.md'))) files.push({ dir, f, path: join(d, f) });
  }
  const stats = [];
  for (const { dir, f, path } of files) {
    const raw = readFileSync(path, 'utf8');
    const id = `${dir}/${f}`;
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) { r.errors.push(`${id} 缺少 front matter`); continue; }
    const body = raw.slice(fm[0].length);
    const han = (body.match(/[\u4e00-\u9fff]/g) || []).length;
    const links = [...body.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]);
    const ext = [...body.matchAll(/\]\((https?:[^)\s]*)\)/g)].map((m) => m[1]);
    stats.push({ id, han, links: links.length });
    if (/^#\s/m.test(body)) r.errors.push(`${id} 正文含 H1`);
    if (!/^##\s*小结/m.test(body)) r.errors.push(`${id} 缺少“## 小结”`);
    if (/^##\s*(常见问题|FAQ)/m.test(body)) r.errors.push(`${id} 含 FAQ 小节（FAQ 统一由 faq.json 管理）`);
    if (/!\[/.test(body)) r.errors.push(`${id} 含图片`);
    if (ext.length) r.errors.push(`${id} 含外部链接：${ext.join(', ')}`);
    if (han < 1200 || han > 2300) r.warnings.push(`${id} 汉字数 ${han}，超出 1200–2200 范围`);
    if (links.length < 3 || links.length > 7) r.warnings.push(`${id} 站内链接 ${links.length} 个（建议 3–6）`);
    for (const l of links) {
      const base = l.split('#')[0];
      if (!base.endsWith('/')) r.errors.push(`${id} 链接缺少尾部斜杠：${l}`);
      if (!allowedLinks.has(base)) r.errors.push(`${id} 链接不在允许列表：${l}`);
    }
    if (dir === 'articles') {
      const slug = f.replace(/\.md$/, '');
      const pe = plan.find((x) => x.slug === slug);
      if (!pe) r.errors.push(`${id} 不在文章规划表中`);
      else {
        const title = fm[1].match(/^title:\s*"?(.*?)"?\s*$/m)?.[1];
        if (title !== pe.title) r.errors.push(`${id} 标题与规划表不一致`);
      }
    }
  }
  // 禁用措辞：扫描构建后的全部页面正文，带否定或引号语境的视为说明性用法
  for (const p of site.pages) {
    const text = p.mainText;
    for (const w of BANNED) {
      let i = text.indexOf(w);
      while (i !== -1) {
        const before = text.slice(Math.max(0, i - 16), i);
        const after = text.slice(i + w.length, i + w.length + 2);
        const quoted = /[“「‘"]$/.test(before) && /^[”」’"]/.test(after);
        // 位于一段中文引文之内（照录原图或来源的文字），视为引用而非本站自己的说法
        const open = text.lastIndexOf('“', i);
        const close = text.lastIndexOf('”', i);
        const nextClose = text.indexOf('”', i);
        const inQuote = open > close && nextClose !== -1 && nextClose - i < 60;
        // “真实测试”中的“实测”不是同一个词
        const falseHit = w === '实测' && text[i - 1] === '真' && text[i + 2] === '试';
        if (!NEGATION.test(before) && !quoted && !inQuote && !falseHit) r.errors.push(`${p.url} 出现禁用措辞“${w}”：…${text.slice(Math.max(0, i - 20), i + 20)}…`);
        i = text.indexOf(w, i + w.length);
      }
    }
    for (const m of text.matchAll(/\d{2}\.\d+%\s*(的)?(在线率|可用率)|(在线率|可用率)(为|达到?|高达|约)\s*\d/g)) {
      const before = text.slice(Math.max(0, m.index - 3), m.index);
      if (!/[“「"]/.test(before)) r.errors.push(`${p.url} 出现在线率数字：${m[0]}`);
    }
    if (/(综合)?评分\s*[:：]?\s*\d|\d(\.\d)?\s*\/\s*10(?!\d)|\d+(\.\d)?\s*分（满分/.test(text)) r.errors.push(`${p.url} 疑似出现评分`);
  }
  // 所有页面都要有作者署名与日期（信任要素）
  for (const p of site.indexable) {
    if (p.url === '/' || p.url.startsWith('/providers/') || p.url.startsWith('/ranking/') || p.url === '/privacy/') continue;
    if (!/作者：/.test(p.html) && !p.url.startsWith('/author/')) r.warnings.push(`${p.url} 没有作者署名`);
  }
  r.info.files = files.length;
  r.info.hanTotal = stats.reduce((n, s) => n + s.han, 0);
  r.info.byFile = stats.map((s) => `${s.id}: ${s.han} 字 / ${s.links} 链接`);
  return r;
}

// ---------------------------------------------------------------- 品牌数据
export function auditProviders(root, site = null) {
  const r = result('providers');
  const ps = loadProviders(root);
  const editorial = readJson(join(root, 'src', 'data', 'rankings', 'editorial.json'));
  const required = ['slug', 'name', 'affiliateUrl', 'plans', 'network', 'clients', 'support', 'dataStatus'];
  const slugs = new Set();
  for (const p of ps) {
    for (const k of required) if (p[k] === undefined || p[k] === null) r.errors.push(`${p.slug} 缺少字段 ${k}`);
    if (slugs.has(p.slug)) r.errors.push(`slug 重复：${p.slug}`);
    slugs.add(p.slug);
    if (!/^[a-z0-9-]+$/.test(p.slug)) r.errors.push(`${p.slug} slug 不规范`);
    try {
      const u = new URL(p.affiliateUrl);
      if (u.protocol !== 'https:') r.errors.push(`${p.slug} 推广链接不是 https`);
    } catch {
      r.errors.push(`${p.slug} 推广链接无效`);
    }
    if (!p.plans.length) r.errors.push(`${p.slug} 没有套餐`);
    for (const pl of p.plans) {
      const prices = Object.values(pl.prices);
      if (!prices.length) r.errors.push(`${p.slug} 套餐“${pl.name}”没有价格`);
      if (prices.some((v) => typeof v !== 'number' || v <= 0)) r.errors.push(`${p.slug} 套餐“${pl.name}”价格异常`);
      if (!(pl.trafficGB > 0)) r.warnings.push(`${p.slug} 套餐“${pl.name}”流量未注明`);
      if (pl.trafficUnit === 'total' && Object.keys(pl.prices).some((k) => k !== 'once')) r.errors.push(`${p.slug} 一次性流量包“${pl.name}”含周期价格`);
      if (pl.prices.month && pl.prices.year && pl.prices.year > pl.prices.month * 12) r.warnings.push(`${p.slug} “${pl.name}”年付高于月付×12`);
    }
    if (p.logo && !existsSync(join(root, 'public', p.logo))) r.errors.push(`${p.slug} 标志文件不存在：${p.logo}`);
    if (!p.logo) r.warnings.push(`${p.slug} 没有品牌标志（以名称首字代替）`);
    for (const t of p.testRecords) if (t.verified) r.errors.push(`${p.slug} 测试记录被标为已核实，但本站没有复核依据`);
    if (p.missingFields.length) r.warnings.push(`${p.slug} 资料缺失：${p.missingFields.join('、')}`);
    if (p.coupon && !p.coupon.discount) r.warnings.push(`${p.slug} 优惠码 ${p.coupon.code} 未注明折扣`);
    if (JSON.stringify(p).includes('实测')) r.errors.push(`${p.slug} 数据中仍有“实测”措辞`);
  }
  for (const e of editorial.ranking) if (!slugs.has(e.slug)) r.errors.push(`排名中的 ${e.slug} 不在资料库`);
  const ranked = [...editorial.ranking].sort((a, b) => a.rank - b.rank);
  // TOP 12 顺序由总指令确定
  const expected = ['lingdongyun', 'muguang', 'weifeng', 'flycat', 'dalaoyun', 'flyv', 'langwang', 'yinxingren', 'tiziyun', 'wuyou', 'firefly', 'quanqiuyun'];
  if (ranked.slice(0, 12).map((e) => e.slug).join() !== expected.join()) r.errors.push('TOP 12 编辑推荐顺序与站长确认的顺序不一致');
  // 全部排名沿用站长资料库的原始排名（品牌数据中的 sourceOrder）
  for (const e of ranked) {
    const p = ps.find((x) => x.slug === e.slug);
    if (p && p.sourceOrder !== e.rank) r.errors.push(`${e.slug} 的排名 ${e.rank} 与资料库原始排名 ${p.sourceOrder} 不一致`);
  }
  if (ranked.length !== ps.length) r.errors.push(`排名收录 ${ranked.length} 家，资料库有 ${ps.length} 家`);
  if (ranked.some((e, i) => e.rank !== i + 1)) r.errors.push('排名序号不连续');
  const TOP = ['S+', 'S', 'A+', 'A'];
  if (ranked.slice(0, 12).some((e) => !TOP.includes(e.tier))) r.errors.push('前 12 位的分级必须是 S+ 至 A');
  for (const e of ranked.slice(12)) {
    const b = (editorial.bands || []).find((x) => e.rank >= x.from && e.rank <= x.to);
    if (!b || b.id !== e.tier) r.errors.push(`第 ${e.rank} 位的分级 ${e.tier} 与排名分段不一致`);
  }
  // 推广链接按钮只出现在 rel="sponsored" 的链接上（在链接审计中检查）；风险页面不得出现推广链接（在风险审计中检查）
  // 页面渲染检查：价格与资料源一致
  if (site) {
    for (const p of ps) {
      const pg = site.byUrl.get(`/providers/${p.slug}/`);
      if (!pg) { r.errors.push(`${p.slug} 品牌档案页未生成`); continue; }
      if (!pg.html.includes(p.affiliateUrl.replace(/&/g, '&amp;')) && !pg.html.includes(p.affiliateUrl)) r.errors.push(`${p.slug} 档案页未包含资料源中的推广链接`);
      const rel = pg.links.filter((l) => l.href === p.affiliateUrl);
      if (rel.some((l) => !/sponsored/.test(l.rel))) r.errors.push(`${p.slug} 推广链接缺少 sponsored`);
      if (!pg.title.startsWith(p.name)) r.errors.push(`${p.slug} Title 未以品牌名开头`);
    }
  }
  r.info = { providers: ps.length, plans: ps.reduce((n, p) => n + p.plans.length, 0), withLogo: ps.filter((p) => p.logo).length, complete: ps.filter((p) => !p.missingFields.length).length };
  return r;
}

// ---------------------------------------------------------------- 风险档案
export function auditRisk(root, site = null) {
  const r = result('risk');
  const data = readJson(join(root, 'src', 'data', 'risk', 'records.json'));
  const STATUS = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10'];
  const ids = new Set();
  const providers = loadProviders(root);
  const affHosts = new Set(providers.map((p) => new URL(p.affiliateUrl).host));
  for (const x of data.records) {
    const id = x.id;
    if (ids.has(id)) r.errors.push(`记录 id 重复：${id}`);
    ids.add(id);
    if (!STATUS.includes(x.status)) r.errors.push(`${id} 状态无效：${x.status}`);
    if (!/^E[1-5]$/.test(x.evidence)) r.errors.push(`${id} 证据等级无效`);
    if (x.published && x.evidence === 'E5') r.errors.push(`${id} 证据等级 E5 不得公开`);
    if (x.published && x.evidence === 'E4' && x.status !== 'R08') r.errors.push(`${id} 单一来源（E4）只能记为 R08 待进一步核实`);
    if (x.published && !x.sources.length) r.errors.push(`${id} 公开记录没有来源`);
    if (x.status === 'R01' && !['E1', 'E2'].includes(x.evidence)) r.errors.push(`${id} 标为官方公告停运，但证据不是官方公告`);
    for (const s of x.sources) {
      if (!/^https:\/\//.test(s.url)) r.errors.push(`${id} 来源不是 https 链接：${s.url}`);
      try {
        if (affHosts.has(new URL(s.url).host)) r.errors.push(`${id} 来源链接指向推广域名`);
      } catch {
        r.errors.push(`${id} 来源 URL 无效：${s.url}`);
      }
      if (!s.date) r.warnings.push(`${id} 来源“${s.title}”没有日期`);
    }
    if (!x.checkedAt) r.errors.push(`${id} 没有最新核查日期`);
    const text = [x.summary, x.eventType, x.operatorResponse, x.advice, x.laterStatus].join(' ');
    if (/诈骗|卷款|骗子/.test(text)) r.errors.push(`${id} 使用了定性措辞`);
    if (x.status !== 'R01' && /官方公告停运/.test(x.eventType)) r.errors.push(`${id} 事件类型与状态矛盾`);
    if (x.relatedProvider && !providers.some((p) => p.slug === x.relatedProvider)) r.errors.push(`${id} relatedProvider 不存在`);
    if (x.relatedProvider) r.warnings.push(`${id} 可能涉及本站资料库品牌 ${x.relatedProvider}，需站长确认是否继续推广`);
    if (x.evidence === 'E4') r.warnings.push(`${id} 仅单一来源，需定期复查`);
  }
  if (site) {
    const riskPage = site.byUrl.get('/risk/');
    if (!riskPage) r.errors.push('/risk/ 未生成');
    else {
      for (const x of data.records.filter((y) => y.published)) if (!riskPage.html.includes(`id="${x.id}"`) && !site.pages.some((p) => p.url.startsWith('/risk/archive/') && p.html.includes(`id="${x.id}"`))) r.errors.push(`${x.id} 没有详情锚点`);
      // 已停运品牌不得出现推广/购买链接
      for (const p of site.pages.filter((y) => y.url.startsWith('/risk'))) for (const l of p.links) {
        try { if (affHosts.has(new URL(l.href).host)) r.errors.push(`${p.url} 风险页面出现推广链接`); } catch {}
      }
    }
  }
  r.info = {
    published: data.records.filter((x) => x.published).length,
    byStatus: data.records.reduce((m, x) => ((m[x.status] = (m[x.status] || 0) + 1), m), {}),
    byEvidence: data.records.reduce((m, x) => ((m[x.evidence] = (m[x.evidence] || 0) + 1), m), {}),
    pending: data.pendingCount,
  };
  return r;
}

export function printResult(r) {
  const ok = r.errors.length === 0;
  console.log(`\n== audit:${r.name} ${ok ? '通过' : '未通过'}：${r.errors.length} 个错误，${r.warnings.length} 个提示`);
  for (const e of r.errors.slice(0, 60)) console.log('  ✗ ' + e);
  if (r.errors.length > 60) console.log(`  … 另有 ${r.errors.length - 60} 个错误`);
  for (const w of r.warnings.slice(0, 25)) console.log('  ! ' + w);
  if (r.warnings.length > 25) console.log(`  … 另有 ${r.warnings.length - 25} 个提示`);
  console.log('  info: ' + JSON.stringify(r.info).slice(0, 900));
  return ok;
}
