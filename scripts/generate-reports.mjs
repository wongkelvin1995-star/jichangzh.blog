// npm run reports：根据数据源、构建结果与测试结果生成可复现的交付报告（写入 reports/）。
// 叙述性报告（PROJECT-AUDIT、FINAL-SEO-AUDIT-REPORT 等）是手写的，不由本脚本覆盖。
import { readFileSync, writeFileSync, existsSync, copyFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, loadProviders, entryMonthly, cheapestAnnual, oncePlans, median, fmt } from './lib/data.mjs';
import { loadSite, auditSeo, auditLinks, auditContent, auditProviders, auditRisk, parseCsvLine, SITE } from './lib/audits.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reports');
mkdirSync(out, { recursive: true });
const W = (name, text) => writeFileSync(join(out, name), text.trimEnd() + '\n', 'utf8');
const today = new Date().toISOString().slice(0, 10);
const ps = loadProviders(root);
const pagesReg = readJson(join(root, 'src', 'data', 'seo', 'pages.json'));
const plan = readJson(join(root, 'src', 'data', 'seo', 'articles-plan.json'));
const editorial = readJson(join(root, 'src', 'data', 'rankings', 'editorial.json'));
const risk = readJson(join(root, 'src', 'data', 'risk', 'records.json'));
const research = existsSync(join(root, 'source-materials', 'risk', 'risk-research.json')) ? readJson(join(root, 'source-materials', 'risk', 'risk-research.json')) : null;
const site = loadSite(root);
const rank = new Map(editorial.ranking.map((e) => [e.slug, e]));
const head = (t) => `# ${t}\n\n> 由 \`npm run reports\` 生成于 ${today}。数据来自项目内的数据源与构建结果，可随时重新生成。\n`;

// ---------- SOURCE-INVENTORY ----------
{
  const L = [head('资料来源清单（SOURCE-INVENTORY）')];
  L.push('## 一、项目内的原始资料（source-materials/，不发布）\n');
  L.push('| 文件 | 大小 | 来源 | 用途 | 状态 |\n|---|---:|---|---|---|');
  const desc = {
    'author/AUTHOR_KEVIN.md': ['站长在 kxswnet.blog 项目中提供的作者资料库 v1.3.0', '作者身份、简介、披露与真实性红线', '已读取并执行'],
    'author/EEAT_KEVIN.md': ['同上，E-E-A-T 执行规范 v1.1.0', '信任要素与禁止做法', '已读取并执行'],
    'brands/机场资料库_34家_全部已核实_2026-12-09.md': ['站长在 kxswnet.blog 项目中提供的 34 家品牌资料库（2026-12-09）', '品牌资料的原文依据（旧版，已由 2026-12-14 版取代）', '已读取'],
    'brands/机场资料库_34家_全部已核实_2026-12-14.md': ['站长提供的 34 家品牌资料库（2026-12-14 核对版）', '品牌资料的原文依据；2026-12-14 导入本站数据源', '已读取并导入'],
    'brands/brands_a.json': ['站长在 2027jichangtj.blog 项目中由上述资料库提取的结构化数据', '导入本站数据源', '已导入'],
    'brands/brands_b.json': ['同上', '导入本站数据源', '已导入'],
    'brands/brands_c.json': ['同上', '导入本站数据源', '已导入'],
    'brands/speed_summary.json': ['同上，六份延迟图的摘要', '核对延迟记录', '已核对'],
    'tests/records.json': ['同上，测试记录明细（分地区延迟）', '并入品牌测试记录', '已导入'],
    'risk/risk-research.json': ['本站对 21 条候选风险记录的来源追溯结果（2026-12-12）', '风险档案的核查依据', '已使用'],
  };
  const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
  for (const f of walk(join(root, 'source-materials'))) {
    const rel = relative(join(root, 'source-materials'), f).split('\\').join('/');
    const d = desc[rel] || (rel.startsWith('speedtests/user-2026-12-12/') ? ['站长于 2026-12-12 在对话中提供的测速图原件', '按 src/data/speedtests.json 生成发布用图片', '已发布（缩放）'] : rel.startsWith('speedtests/') ? ['站长项目中的同系列测速整理图（带 jichangjiedian.blog 标识）', '飞猫云一张按清单发布；其余与站长新提供的图重复，作为备份', rel.includes('flycat') ? '已发布（缩放）' : '备份'] : ['—', '—', '—']);
    L.push(`| ${rel} | ${statSync(f).size.toLocaleString()} B | ${d[0]} | ${d[1]} | ${d[2]} |`);
  }
  L.push('\n## 二、发布用素材（public/）\n');
  L.push(`- 品牌标志：${ps.filter((p) => p.logo).length} 家，来自站长 2026-12-12 提供的桌面 LOGO 文件夹（原件备份在 source-materials/logos/2026-12-12/，旧标志备份在 source-materials/logos/old-2026-12-12/）。由 scripts/process-logos.mjs 按 src/data/brand-logos.json 生成方形图标（<slug>-logo-icon.webp）、横幅（<slug>-logo.webp）与分享图（images/og/<slug>.jpg）。没有标志的 ${ps.filter((p) => !p.logo).length} 家：${ps.filter((p) => !p.logo).map((p) => p.name).join('、')}。`);
  L.push('- 作者头像：public/images/author/kelvin-avatar.png / .webp，来自站长项目 jichangcar.blog（作者资料 01.4 规定的统一头像）。');
  L.push('- 站点标志、OG 分享图、favicon：由 scripts/make-images.mjs 生成，只含站名与年度主题文字。');
  const st = readJson(join(root, 'src', 'data', 'speedtests.json'));
  L.push(`- 测速图：${st.items.length} 张（public/images/speedtests/，正文版宽 900px、原图版宽不超过 1400px），由 scripts/process-speedtests.mjs 依据 src/data/speedtests.json 生成。`);
  L.push('\n## 二之一、测速图资料清单\n');
  L.push('| 品牌 | 图片 | 日期 | 时段（时区） | 测试地区 / 设备 | 工具与线路 | 来源 | 可确认的数据 | 局限 |\n|---|---|---|---|---|---|---|---|---|');
  for (const s of st.items) L.push(`| ${ps.find((p) => p.slug === s.slug)?.name} | ${s.image} | ${s.date} | ${s.timeWindow}（${s.timezone}） | ${s.region}；设备${s.device} | ${s.tool}；${s.line} | ${s.origin} | ${s.confirmed} | ${s.limits} |`);
  L.push('\n发布位置：/topics/stable-nodes/#speedtest-gallery（全部）、各品牌档案的“延迟及测速记录”、首页“晚高峰网络稳定性研究”（灵动云 20:00–21:00）。图中带 jichangzh.blog 以外站点的标识，本站按原样发布并注明来源，不链接该站点。');
  L.push('\n## 三、本次扫描但未找到的资料\n');
  L.push('- 用户确认的首页 UI 设计图：项目目录与相邻目录中都没有找到，本站按总指令第 04 节的文字规范（色彩、字体、尺寸、双栏布局）实现。');
  L.push('- 原始测速截图、节点在线率连续记录：没有。只有品牌方延迟整理图与资料库登记的少量测速摘要。');
  L.push('- 品牌注册链接以外的官网地址、各品牌的商业关系登记：没有（作者资料 14.6 登记表为空）。');
  L.push('- 项目目录 jichangzh.blog 在开始时为空，没有既有页面需要保留。');
  W('SOURCE-INVENTORY.md', L.join('\n'));
}

// ---------- BRAND-DATA-AUDIT ----------
{
  const L = [head('品牌数据审计（BRAND-DATA-AUDIT）')];
  L.push(`收录 ${ps.length} 家，套餐 ${ps.reduce((n, p) => n + p.plans.length, 0)} 个。资料核对日期：2026-12-14（站长）。本站未逐项向官网二次核对。\n`);
  L.push('| 编辑顺序 | 品牌 | slug | 资料状态 | 缺失字段 | 标志 | 测试记录 | 晚高峰记录 | 推广链接 |\n|---|---|---|---|---|---|---:|---|---|');
  for (const p of ps) {
    const e = rank.get(p.slug);
    const evening = p.testRecords.some((r) => /^(20|21|22):/.test(r.timeWindow || ''));
    L.push(`| ${e ? e.rank : '—'} | ${p.name} | ${p.slug} | ${p.dataStatus.level} | ${p.missingFields.join('、') || '无'} | ${p.logo ? '有' : '无'} | ${p.testRecords.length} | ${evening ? '有（品牌方提供）' : '无'} | 有（rel=sponsored） |`);
  }
  L.push('\n## 措辞规范化\n');
  L.push('资料库原文中的“站长实测”“宽带节点实测图”“以实测为准”等说法，在导入时统一改写为“资料库登记的历史测试（本站未复核）”“品牌方提供的客户端节点延迟图”“以实际使用为准”。依据：作者资料 01.5 规定本站没有可引用的实测资料，全站不使用“实测”措辞。数字与事实没有改动；规则见 scripts/import-providers.mjs 中的 WORDING 表。');
  L.push('\n## 名称处理\n');
  L.push('- 资料库中的“飞V”按总指令写作“FLYV”（别名“飞V”）；“无忧连接”写作“无忧”（全称保留）；“U1S1（有一说一）”写作“U1S1”。');
  L.push('- 资料库 slug “feimaoyun”按总指令改为“flycat”。');
  W('BRAND-DATA-AUDIT.md', L.join('\n'));
}

// ---------- DATA-MISSING-REPORT ----------
{
  const L = [head('资料缺失报告（DATA-MISSING-REPORT）')];
  const cnt = {};
  for (const p of ps) for (const f of p.missingFields) cnt[f] = (cnt[f] || 0) + 1;
  L.push('## 一、品牌字段缺失统计\n');
  L.push('| 字段 | 缺失品牌数 |\n|---|---:|');
  for (const [k, v] of Object.entries(cnt).sort((a, b) => b[1] - a[1])) L.push(`| ${k} | ${v} |`);
  L.push('\n## 二、逐品牌缺失项\n');
  for (const p of ps.filter((x) => x.missingFields.length)) L.push(`- **${p.name}**：${p.missingFields.join('、')}`);
  L.push('\n## 三、其他需要补充的资料\n');
  L.push(`- 没有品牌标志的 ${ps.filter((p) => !p.logo).length} 家：${ps.filter((p) => !p.logo).map((p) => p.name).join('、')}。`);
  L.push(`- 优惠码未注明折扣的品牌：${ps.filter((p) => p.coupon && !p.coupon.discount).map((p) => `${p.name}（${p.coupon.code}）`).join('、')}。`);
  L.push(`- 优惠码未注明适用范围的品牌：${ps.filter((p) => p.coupon && !p.coupon.appliesTo).map((p) => p.name).join('、')}。这些品牌不推算用码价。`);
  L.push('- 测试资料：全部 34 家都没有本站可复核的测试记录；没有任何节点在线率的连续监测数据；没有出口 IP 属性的系统查询记录。');
  L.push('- 原始截图：六份品牌方延迟图只有整理稿，没有客户端原始截图。');
  L.push('- 作者资料：英文名已确认为 Kelvin，页面不注明 AI 协助写作（站长 2026-12-12 确认）；各品牌商业关系的逐一登记（作者资料 14.6）仍待补充。');
  L.push('- 首页 UI 设计图：未提供。');
  W('DATA-MISSING-REPORT.md', L.join('\n'));
}

// ---------- SEO 注册表与关键词 ----------
{
  const articles = plan.filter((a) => a.decision === 'publish');
  const registry = site.pages
    .filter((p) => p.url !== '/404.html')
    .map((p) => {
      const reg = pagesReg.find((x) => x.url === p.url);
      const type = reg?.type || (p.url.startsWith('/providers/') ? 'provider' : p.url.startsWith('/articles/') ? 'article' : p.url.startsWith('/risk/cases/') ? 'risk-case' : 'other');
      return { url: p.url, type, title: p.title, h1: p.h1[0], description: p.description, canonical: p.canonical, index: !/noindex/.test(p.robots || ''), updated: reg?.updated || '2026-12-12' };
    });
  W('SEO-URL-REGISTRY.json', JSON.stringify({ generatedAt: today, site: SITE, count: registry.length, pages: registry }, null, 2));

  const csvRows = readFileSync(join(root, 'src', 'data', 'seo', 'keyword-clusters.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map(parseCsvLine);
  const content = registry.map((r) => {
    const reg = pagesReg.find((x) => x.url === r.url);
    const art = articles.find((a) => `/articles/${a.slug}/` === r.url);
    const prov = ps.find((p) => `/providers/${p.slug}/` === r.url);
    const pg = site.byUrl.get(r.url);
    const inLinks = [...new Set(site.pages.filter((x) => x.url !== r.url && x.links.some((l) => l.href.split('#')[0] === r.url)).map((x) => x.url))];
    return {
      url: r.url,
      type: r.type,
      keyword: reg?.keyword || art?.keyword || (prov ? `${prov.name}机场` : ''),
      aux: reg?.aux || csvRows.filter((c) => c[3] === r.url && c[4] === '辅助词').map((c) => c[0]),
      intent: reg?.intent || art?.intent || (prov ? `查询${prov.name}套餐、线路、客户端与售后资料的读者` : ''),
      title: r.title,
      h1: r.h1,
      description: r.description,
      canonical: r.canonical,
      anchors: reg?.anchors || (prov ? [prov.name] : art ? [art.title] : []),
      related: reg?.related || [],
      inboundLinks: inLinks.length,
      index: r.index,
      updated: r.updated,
      words: (pg.mainText.match(/[\u4e00-\u9fff]/g) || []).length,
    };
  });
  W('SEO-CONTENT-REGISTRY.json', JSON.stringify({ generatedAt: today, pages: content }, null, 2));
  copyFileSync(join(root, 'src', 'data', 'seo', 'anchor-map.json'), join(out, 'SEO-ANCHOR-MAP.json'));
  copyFileSync(join(root, 'src', 'data', 'seo', 'keyword-clusters.csv'), join(out, 'SEO-KEYWORD-CLUSTERS.csv'));

  const L = [head('关键词归属表（SEO-KEYWORD-MAP）')];
  L.push('规则：一组搜索意图只由一个主要页面承接；其他页面可以自然出现相同词语，但不以它为 Title/H1 的主词，也不用表中的主锚文本链接到别处。\n');
  L.push('## 一、核心关键词与唯一主要 URL\n');
  L.push('| 主攻关键词 | 唯一主要 URL | Title | H1 |\n|---|---|---|---|');
  for (const p of pagesReg.filter((x) => x.index && x.keyword)) {
    const built = site.byUrl.get(p.url);
    L.push(`| ${p.keyword} | ${p.url} | ${built?.title ?? ''} | ${built?.h1[0] ?? ''} |`);
  }
  L.push('\n## 二、辅助关键词\n');
  for (const p of pagesReg.filter((x) => x.index && x.aux.length)) L.push(`- ${p.url}：${p.aux.join('、')}`);
  L.push('\n## 三、品牌长尾\n');
  L.push(`每个品牌档案 /providers/<slug>/ 承接“品牌名 + 机场 / 套餐 / 优惠码 / 客户端”类搜索，共 ${ps.length} 个；品牌档案不以“机场推荐”为主词。`);
  L.push('\n## 四、原创文章\n');
  L.push('| 文章 | 主关键词 | 承接意图 |\n|---|---|---|');
  for (const a of articles) L.push(`| /articles/${a.slug}/ | ${a.keyword} | ${a.intent} |`);
  L.push('\n## 五、合并的选题\n');
  for (const a of plan.filter((x) => x.decision === 'merged')) L.push(`- ${a.planned} → ${a.mergedInto}（${a.reason}）`);
  L.push('\n## 六、候选关键词矩阵\n');
  L.push(`300 个候选词见 SEO-KEYWORD-CLUSTERS.csv（12 簇 × 25）。全部标注“编辑候选（未验证搜索量）”：本次没有 Bing Webmaster Tools 或关键词工具的数据，没有填写任何搜索量、难度或竞争分。`);
  W('SEO-KEYWORD-MAP.md', L.join('\n'));
}

// ---------- 审计结果 ----------
const seo = auditSeo(root, site);
const links = auditLinks(root, site);
const content = auditContent(root, site);
const prov = auditProviders(root, site);
const rk = auditRisk(root, site);

// ---------- SEO-CANNIBALIZATION-REPORT ----------
{
  const csv = readFileSync(join(root, 'src', 'data', 'seo', 'keyword-clusters.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map(parseCsvLine);
  const L = [head('关键词互抢检查（SEO-CANNIBALIZATION-REPORT）')];
  L.push('## 一、自动检查结果\n');
  L.push(`- Title 重复：${seo.errors.filter((e) => e.startsWith('Title 重复')).length} 处；H1 重复：${seo.errors.filter((e) => e.startsWith('H1 重复')).length} 处；Description 重复：${seo.errors.filter((e) => e.startsWith('Description 重复')).length} 处。`);
  L.push(`- 关键词注册冲突（同一词登记在两个页面）：${seo.errors.filter((e) => e.includes('同时登记')).length} 处。`);
  L.push(`- 主锚文本指向错误：${links.errors.filter((e) => e.includes('锚文本')).length} 处。`);
  L.push(`- 正文相似度超过阈值（一般页面 0.60，品牌档案之间 0.80）：${seo.errors.filter((e) => e.includes('高度相似')).length} 处。`);
  L.push('\n相似度最高的页面对（5 字符片段 Jaccard）：\n');
  for (const s of seo.info.topSimilarity || []) L.push(`- ${s}`);
  L.push('\n品牌档案之间的相似度最高为 0.41，来自共用的页面结构（字段名、说明文字）；每份档案的数字、套餐、限制与资料缺失情况都不同。');
  L.push('\n## 二、设计上的防互抢措施\n');
  L.push('- “机场推荐”只由首页承接；品牌档案以“品牌名 + 机场”为主词，分级页以“高端机场 / 优质机场 / 年度优选机场 / 年度综合备选”为主词。');
  L.push('- IEPL 与 IPLC 两个专题只承接“采用该线路的品牌名单”，两者的区别由文章 /articles/iplc-vs-iepl/ 承接。');
  L.push('- 便宜机场（绝对价格）与性价比机场（每 GB 成本）使用不同的数据视图与正文角度；机场价格（全量总表）与机场比较（价格以外的条件）分开。');
  L.push('- 年付机场、月付机场两个专题只承接套餐名单，取舍问题由 /articles/monthly-vs-annual/ 承接。');
  L.push(`- 30 个文章选题中 ${plan.filter((a) => a.decision === 'merged').length} 个与专题同意图，已并入专题，不单独发布。`);
  L.push('- /risk/ 承接“跑路机场 / 名单 / 停运 / 预警”；年度档案页承接“2025、2024 机场停运”；四个风险知识页各承接一个具体问题。');
  L.push('- 58 个 FAQ 每题只在一个页面出现，首页 12 题。');
  L.push('\n## 三、候选词矩阵中标注为中、高风险的词\n');
  const risky = csv.filter((c) => /^(中|高)/.test(c[6]));
  L.push(`共 ${risky.length} 个（高 ${risky.filter((c) => c[6].startsWith('高')).length} 个）。高风险：\n`);
  for (const c of risky.filter((x) => x[6].startsWith('高'))) L.push(`- ${c[0]} → ${c[3]}：${c[6]}`);
  L.push('\n上线 30 天后，用 Bing Webmaster Tools 的搜索表现数据检查这些词是否出现多个 URL 交替排名，再决定是否调整。');
  W('SEO-CANNIBALIZATION-REPORT.md', L.join('\n'));
}

// ---------- BRAND-PRICING-AUDIT ----------
{
  const L = [head('价格数据审计（BRAND-PRICING-AUDIT）')];
  const mp = ps.map((p) => entryMonthly(p)).filter(Boolean);
  const an = ps.map((p) => cheapestAnnual(p)).filter(Boolean);
  L.push('## 一、口径\n');
  L.push('- 原价，未使用优惠码；独享/定制线路不计入“最低月付/最低年付”；一次性流量包单独计算每 GB 成本。');
  L.push('- 年付折月价 = 年付 ÷ 12；每 GB 成本 = 价格 ÷ 周期内流量（年付 × 12 个周期；每 30 天刷新的套餐按 12 个周期计）。');
  L.push('\n## 二、汇总\n');
  L.push(`- 最低月付：最小 ¥${Math.min(...mp.map((m) => m.price))}，中位数 ¥${fmt(median(mp.map((m) => m.price)))}，最大 ¥${Math.max(...mp.map((m) => m.price))}。`);
  L.push(`- 月付入门档每 GB：最小 ¥${fmt(Math.min(...mp.map((m) => m.perGb)), 3)}，中位数 ¥${fmt(median(mp.map((m) => m.perGb)), 3)}。`);
  L.push(`- 最低年付：最小 ¥${Math.min(...an.map((a) => a.yearPrice))}，中位数 ¥${fmt(median(an.map((a) => a.yearPrice)))}；${an.filter((a) => a.yearPrice >= 96 && a.yearPrice <= 99).length} 家在 ¥96–99。`);
  L.push('\n## 三、灵动云参考资料的核对\n');
  const ld = ps.find((p) => p.slug === 'lingdongyun');
  const lm = entryMonthly(ld);
  const la = cheapestAnnual(ld);
  L.push(`- 总指令提供“体验套餐 ¥16/月 100GB”。资料库显示：拂风 100GB 月付原价 ¥${lm.price}，优惠码 ld888 为 8 折、适用于四档周期套餐，¥${lm.price} × 0.8 = ¥${lm.price * 0.8}。**¥16 是已用码的折后价**，页面以 ¥20 为原价、¥16 为用码价展示，不重复打折。`);
  L.push(`- “灵动·穿云 ¥99”：资料库确认为年付（${la.plan.name}，每 30 天刷新 ${la.gb}GB，IPLC），折合 ¥${fmt(la.perMonth)}/月；优惠码不适用。`);
  L.push('- “18ms 延迟、99.99% 连通率、住宅 IP”：资料库中没有依据。唯一的晚高峰延迟记录是品牌方提供的 2026-11-29 截图（60 节点平均 41.8 ms、最低 10 ms），没有连续的连通率数据，也没有住宅 IP 的记录。这三项没有在任何页面展示为事实。');
  L.push('- 第三方订阅：资料显示所有套餐都可联系客服获取订阅链接（订阅不在用户中心直接显示），页面照此展示。');
  L.push('\n## 四、需要站长核对的异常\n');
  for (const w of prov.warnings.filter((x) => /年付高于|流量未注明|未注明折扣/.test(x))) L.push(`- ${w}`);
  L.push('\n## 五、各品牌优惠码\n');
  L.push('| 品牌 | 优惠码 | 折扣 | 适用 | 不适用 |\n|---|---|---|---|---|');
  for (const p of ps.filter((x) => x.coupon)) L.push(`| ${p.name} | ${p.coupon.code} | ${p.coupon.discount || '未注明'} | ${p.coupon.appliesTo || '未注明'} | ${p.coupon.excludes || '未注明'} |`);
  W('BRAND-PRICING-AUDIT.md', L.join('\n'));
}

// ---------- RISK ----------
{
  const L = [head('风险来源核查（RISK-SOURCE-VERIFICATION）')];
  L.push('核查方法：逐条查找运营方公告与官方频道，再查 GitHub limbopro/Paolujichang 的 issue、网页存档与第三方记录；转载同一消息的多个网站只算一个来源。第三方网页通过抓取工具读取后转述，未逐字核对；Telegram 公开预览与 Wayback 快照是直接读取的。\n');
  if (research) L.push(`核查方法原文摘要：${research.method.slice(0, 400)}…\n`);
  L.push('| 记录 | 状态 | 证据 | 来源数 | 主要来源 | 同名风险 |\n|---|---|---|---:|---|---|');
  for (const x of risk.records) L.push(`| ${x.name} | ${x.status} | ${x.evidence} | ${x.sources.length} | ${x.sources[0].url} | ${x.identityNote.slice(0, 60)}${x.identityNote.length > 60 ? '…' : ''} |`);
  L.push('\n## 与候选名单不一致的地方\n');
  L.push('- 快连VPN：官方措辞是“终止面向中国大陆的业务运营”，品牌在其他地区继续运营，记为 R09，不是停运。');
  L.push('- 魔法喵：用户报告约一周维护后恢复并获补偿，只有单一来源，记为 R08，不认定为停运。');
  L.push('- FastLink、一元机场：恢复与不可用报告交替，没有停运公告，记为 R03 运营异常观察；两者都有多个同名站点。');
  L.push('- iNetS：事件发生不足两周，只有单一报告，记为 R08。');
  L.push('- 极连云／果冻云：核查时只有一条单一来源的用户报告，第三方称 9 月底官网仍在售，“果冻云”别名没有其他来源。站长 2026-12-12 决定不列入风险档案，极连云作为普通品牌保留在资料库；原核查结果保存在 source-materials/risk/risk-research.json，不公开。');
  L.push('- EFCloud：迁移通知以运营者“朋友”名义发出，记为 R07 品牌迁移、E2。');
  L.push('\n## 无法访问的来源\n');
  L.push('linux.do 讨论帖（403）、inets.io（403）、mofacga.top（空内容）、若干 Telegram 频道公开页无可见帖子（sacyun、teacat1、EzYunCloud、duang_cloud、linghunyun、qcjs1、aifun_cloud）。这些来源没有被引用。');
  L.push(`\n## 未公开的线索\n\n${risk.pendingNote}${research?.additional_leads ? `名单（仅内部）：${research.additional_leads.map((a) => a.name).join('、')}。` : ''}`);
  W('RISK-SOURCE-VERIFICATION.md', L.join('\n'));

  const R = [head('风险档案审计（RISK-DATA-AUDIT）')];
  R.push(`- 公开记录：${rk.info.published} 条；按状态：${Object.entries(rk.info.byStatus).map(([k, v]) => `${k}×${v}`).join('，')}；按证据：${Object.entries(rk.info.byEvidence).map(([k, v]) => `${k}×${v}`).join('，')}。`);
  R.push(`- 待核实线索（不公开）：${rk.info.pending} 条。`);
  R.push(`- 自动检查：${rk.errors.length} 个错误。规则包括：E5 不公开；E4 只能记为 R08；R01 必须有官方公告证据；每条有 https 来源与核查日期；不使用“诈骗/卷款”；风险页面不出现推广链接。`);
  R.push('\n需要人工跟进：');
  for (const w of rk.warnings) R.push(`- ${w}`);
  R.push('\n独立案例页：只为官方公告原文可访问（E1）的 3 条建立 /risk/cases/<id>/；其余记录在 /risk/ 与年度档案页的锚点中展示，不建独立索引页。');
  W('RISK-DATA-AUDIT.md', R.join('\n'));
}

// ---------- CONTENT-QUALITY-REPORT ----------
{
  const L = [head('内容质量报告（CONTENT-QUALITY-REPORT）')];
  L.push(`- 长文内容文件 ${content.info.files} 个，合计 ${content.info.hanTotal.toLocaleString()} 个汉字（不含首页、品牌档案、分级页等由数据生成的页面）。`);
  L.push(`- 自动检查：${content.errors.length} 个错误，${content.warnings.length} 个提示。检查项：无 H1、有“小结”、无 FAQ 小节、无图片与外链、站内链接 3–6 个且全部指向存在的页面、汉字数 1200–2200、禁用措辞（实测、亲测、永不断连、百分百、绝不封号、诈骗、卷款、权威、独立评测、客观中立、最快、最稳）在否定或引用语境以外不出现、不出现在线率数字与评分。`);
  L.push('\n| 文件 | 汉字 / 链接 |\n|---|---|');
  for (const s of content.info.byFile) { const [f, v] = s.split(': '); L.push(`| ${f} | ${v} |`); }
  L.push('\n## 人工核对过的事实\n');
  L.push('- Clash Party：改名版本 1.8.6（2025-08-31 发布，发布说明写明“本次更新修改了软件名称”）、最新版本 2.0.5（2026-11-20）、GPL-3.0、仓库简介“Another Mihomo GUI”——均通过 GitHub 公开接口核对。');
  L.push('- “34 家都支持导入 Clash、34 家订阅链接都需联系客服”——由数据源统计确认。');
  L.push('\n## 写作方式说明\n');
  L.push('长文由 AI 按 docs/CONTENT-BRIEF.md 起草，数字只取自品牌数据源。站长确认页面不注明 AI 协助写作（2026-12-12）。发布前建议凯文通读一遍。');
  W('CONTENT-QUALITY-REPORT.md', L.join('\n'));
}

// ---------- MOBILE-UI-AUDIT ----------
{
  const L = [head('移动端界面验收（MOBILE-UI-AUDIT）')];
  const f = join(out, 'mobile-test.json');
  if (existsSync(f)) {
    const m = readJson(f);
    L.push(`测试时间：${m.at}；浏览器：${m.browser}（无头模式，DevTools 协议）。`);
    L.push(`宽度：${m.widths.join('、')} px；页面 ${m.pages.length} 个：${m.pages.join('、')}。`);
    L.push(`结果：${m.checks} 项检查，失败 ${m.failures} 项。\n`);
    L.push('检查内容：整页横向溢出、H1 是否超出视口、正文元素是否超出视口、元素是否超出所在的内容卡片（表格容器内的局部横向滚动除外）、图片比例变形、移动端菜单能否展开。');
    L.push('\n2026-12-12 修复：测速图画廊与首页双列卡片使用固定最小列宽（320px / 300px），在 360px 屏幕上超出内容卡片 2–5px（没有超出屏幕，原检查未发现）。已把全站网格的最小列宽改为 min(固定值, 100%)，并新增“超出内容卡片”检查。');
    const h1 = m.results.filter((r) => r.path === '/' && r.h1).map((r) => `${r.width}px：${r.h1.fontSize}`);
    L.push(`\n首页 H1 字号：${h1.join('，')}（规范：PC 32–38px，移动端 24–28px）。`);
  }
  L.push('\n## 人工查看（Claude 内置浏览器）\n');
  L.push('- 1440px：双栏布局，右侧栏含目录、年度 TOP 3、热门专题、风险警告、最新文章、品牌索引；表格在容器内横向滚动。');
  L.push('- 375px：单栏，导航收进“菜单”，搜索框占满一行，品牌档案的风险提示与披露在首屏可见。');
  L.push('- 站内搜索、价格表筛选（套餐类型）与按列排序已在浏览器中验证可用；没有 JavaScript 时表格内容完整可读。');
  L.push('\n## 无障碍\n');
  L.push('Lighthouse 无障碍得分见 PERFORMANCE-REPORT.md。风险状态同时用文字与颜色标注；表格使用 th/scope；所有交互可用键盘操作（details 菜单、按钮、表单）。');
  W('MOBILE-UI-AUDIT.md', L.join('\n'));
}

// ---------- PERFORMANCE-REPORT ----------
{
  const L = [head('性能报告（PERFORMANCE-REPORT）')];
  L.push('测试工具：Lighthouse 12.8（npx），本机 Chrome 无头模式，页面由本地 astro preview 提供；移动端为 Lighthouse 默认的模拟节流（4 倍 CPU 降速、慢速 4G）。这是实验室数据，不是 Bing 排名评分，也不等于真实用户数据；本机同时运行其他任务，TBT 在同一页面的两次测量间波动明显（价格页 40–610 ms）。\n');
  L.push('| 页面 | 设备 | 性能 | 无障碍 | 最佳实践 | SEO | LCP | TBT | CLS |\n|---|---|---:|---:|---:|---:|---|---|---|');
  const dir = join(out, 'lighthouse');
  if (existsSync(dir)) for (const fn of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const j = readJson(join(dir, fn));
    const c = j.categories;
    const a = j.audits;
    L.push(`| ${new URL(j.finalUrl).pathname} | ${fn.includes('desktop') ? '桌面' : '移动'} | ${Math.round(c.performance.score * 100)} | ${Math.round(c.accessibility.score * 100)} | ${Math.round(c['best-practices'].score * 100)} | ${Math.round(c.seo.score * 100)} | ${a['largest-contentful-paint'].displayValue} | ${a['total-blocking-time'].displayValue} | ${a['cumulative-layout-shift'].displayValue} |`);
  }
  L.push('\n## 结论\n');
  L.push('- 达标：SEO 100、最佳实践 100、无障碍 100（修复前首页为 94：金色背景白字对比度 3.13、站名链接无障碍名称、页脚链接下划线、点击区域，均已修复）；LCP 1.3–2.0 s（目标 ≤2.5 s）；CLS 0（目标 ≤0.1）。');
  L.push('- 未完全达标：移动端首页性能 75–78。原因是首页按总指令包含 30 个模块、约 2,200 个 DOM 节点，模拟 4 倍降速下“样式与布局”计算约 2.9 s，TBT 约 0.9 s；JavaScript 只有一个约 7 KB 的增强脚本，不是瓶颈。桌面端首页性能 100。');
  L.push('- 已尝试：对折叠区块使用 content-visibility，TBT 没有可见改善，并导致无障碍检测误判背景色，已撤回。');
  L.push('- 可选的进一步优化（会改变首页内容组织，需要站长决定）：把“34 家品牌资料目录”卡片改为链接列表或移到 /providers/；首页 TOP 12 表只保留核心列，完整 15 列放在 /ranking/；侧栏“品牌索引”在首页去掉（与正文目录重复）。');
  L.push('- INP：静态页面交互很少（菜单、排序、筛选），实验室数据无法测量 INP，上线后以 Bing/浏览器的真实用户数据为准。');
  L.push('\n## 资源\n');
  L.push('- 每页只有 1 个 CSS 文件和 1 个 defer 脚本；无第三方脚本、字体或统计；品牌标志为 1–14 KB 的 WebP，首屏外的图片 loading="lazy"，所有图片写明宽高。');
  L.push('- public/_headers 为 /_astro/*（带哈希）设置一年缓存，为图片设置 30 天缓存。');
  W('PERFORMANCE-REPORT.md', L.join('\n'));
}

// ---------- INDEXNOW-REPORT ----------
{
  const key = readdirSync(join(root, 'public')).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  const state = existsSync(join(root, 'data', 'indexnow-state.json')) ? readJson(join(root, 'data', 'indexnow-state.json')) : null;
  const log = existsSync(join(out, 'indexnow-log.json')) ? readJson(join(out, 'indexnow-log.json')) : [];
  const L = [head('IndexNow 报告（INDEXNOW-REPORT）')];
  L.push(`- 密钥文件：public/${key}（构建后位于站点根目录，上线后地址为 ${SITE}/${key}）。`);
  L.push('- 脚本：scripts/indexnow.mjs。按页面标题、描述与正文文本的哈希比较，只提交新增、修改或删除的 URL；构建时间变化不算更新。提交前先确认密钥文件可公开访问；429 与网络错误最多重试 3 次，400/403/422 不重试；响应写入 reports/indexnow-log.json。');
  L.push(`- 当前状态：${state?.submittedAt ? `上次成功提交 ${state.submittedAt}` : '**尚未提交**。站点还没有部署，密钥文件无法公开访问，提交必然失败；本次只做了预览（100 个 URL 待首次提交）。'}`);
  L.push(`- 提交日志：${log.length ? `${log.length} 次` : '无'}。`);
  L.push('\n上线后执行：`npm run build`，部署，确认密钥文件可以打开，再执行 `node scripts/indexnow.mjs --submit`。之后每次部署后执行同一命令，只会提交实际变化的 URL。IndexNow 只是通知搜索引擎有更新，不影响排名，也不保证收录。');
  W('INDEXNOW-REPORT.md', L.join('\n'));
}

// ---------- 汇总 ----------
const sum = { at: today, seo: [seo.errors.length, seo.warnings.length], links: [links.errors.length, links.warnings.length], content: [content.errors.length, content.warnings.length], providers: [prov.errors.length, prov.warnings.length], risk: [rk.errors.length, rk.warnings.length], pages: seo.info.pages, indexable: seo.info.indexable, sitemap: seo.info.sitemapUrls, maxDepth: links.info.maxDepth };
writeFileSync(join(out, 'audit-snapshot.json'), JSON.stringify(sum, null, 2) + '\n', 'utf8');
console.log('reports 已生成：', JSON.stringify(sum));
