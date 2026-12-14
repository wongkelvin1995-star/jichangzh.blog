// 一次性导入脚本：把站长提供的品牌资料库（source-materials/）转换为本站统一数据源
// src/data/providers/<slug>.json。导入之后，src/data/providers/ 就是全站唯一的品牌数据源，
// 价格、节点数量、推广链接等都只在那里维护。
//
// 用法：node scripts/import-providers.mjs            （已存在的文件不覆盖）
//       node scripts/import-providers.mjs --force    （全部重新生成）
//       node scripts/import-providers.mjs --force --only=quanqiuyun,wuyou   （只重新生成指定品牌）
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'source-materials', 'brands');
const outDir = join(root, 'src', 'data', 'providers');
const force = process.argv.includes('--force');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').filter(Boolean)) : null;

const SOURCE_NAME = '站长提供的品牌资料库《机场资料库（34 家）》2026-12-14 版';
const CHECKED_AT = '2026-12-14';

// 本站规范 slug（与总指令的 URL 规划一致）；未列出的沿用资料库 slug
const SLUG_OVERRIDE = { feimaoyun: 'flycat' };
// 本站展示名称（与总指令 TOP 12 的品牌写法一致）
const NAME_OVERRIDE = {
  flyv: { name: 'FLYV', aliases: ['飞V'] },
  wuyou: { name: '无忧', fullName: '无忧连接', aliases: ['无忧连接'] },
  u1s1: { name: 'U1S1', fullName: 'U1S1（有一说一）', aliases: ['有一说一'] },
};
// 品牌标志统一登记在 src/data/brand-logos.json
const LOGO_DATA = JSON.parse(readFileSync(join(root, 'src', 'data', 'brand-logos.json'), 'utf8')).logos;
// 对资料库的补充（有明确来源，如站长提供的品牌标志字标）
const OVERRIDES = existsSync(join(srcDir, 'overrides.json'))
  ? JSON.parse(readFileSync(join(srcDir, 'overrides.json'), 'utf8')).overrides
  : {};

// 措辞规范：本站没有可引用的自有实测资料（见作者资料 01.5），资料库原文中的“实测”类说法
// 改写为准确的来源描述，不改变数字与事实。顺序重要：先替换较长的短语。
const WORDING = [
  ['站长实测结论：', '资料库登记的一次历史测试结论（本站未复核）：'],
  ['站长实测：', '资料库登记的一次历史测试（本站未复核）：'],
  ['站长实测', '资料库登记的测速记录'],
  ['宽带节点实测图', '品牌方提供的客户端节点延迟图'],
  ['节点测速与实测：待观察实测中', '节点测速：暂无测试记录'],
  ['（图中注明非本站独立实测）', '（图中注明非独立测试）'],
  ['（实测图统计）', '（品牌方延迟图统计）'],
  ['实测图：', '品牌方延迟图：'],
  ['实测图中', '品牌方延迟图中'],
  ['实测图数据', '品牌方延迟图数据'],
  ['实测图', '品牌方延迟图'],
  ['实测为凌晨', '该延迟图为凌晨'],
  ['以节点实测为准', '以节点实际使用情况为准'],
  ['以实测为准', '以实际使用为准'],
  ['实测 ', '品牌方延迟图中 '],
  ['实测', '测试'],
];
const fixWording = (v) => {
  if (typeof v === 'string') return WORDING.reduce((s, [a, b]) => s.split(a).join(b), v);
  if (Array.isArray(v)) return v.map(fixWording);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fixWording(x)]));
  return v;
};

const read = (f) => fixWording(JSON.parse(readFileSync(join(srcDir, f), 'utf8').replace(/^﻿/, '')));
const brands = [...read('brands_a.json'), ...read('brands_b.json'), ...read('brands_c.json')].sort(
  (a, b) => a.order - b.order,
);
const tests = fixWording(JSON.parse(
  readFileSync(join(root, 'source-materials', 'tests', 'records.json'), 'utf8').replace(/^﻿/, ''),
));

const clean = (v) => (v === undefined || v === '' ? null : v);
const noteOf = (notes, key) => {
  const hit = (notes || []).find((n) => n.startsWith(key));
  return hit ? hit.slice(key.length).replace(/^[：:]\s*/, '') : null;
};

mkdirSync(outDir, { recursive: true });
let written = 0;
let skipped = 0;

for (const b of brands) {
  const slug = SLUG_OVERRIDE[b.slug] || b.slug;
  const override = NAME_OVERRIDE[slug] || {};
  const file = join(outDir, `${slug}.json`);
  if (only && !only.has(slug)) {
    skipped++;
    continue;
  }
  if (existsSync(file) && !force) {
    skipped++;
    continue;
  }

  // 把测试明细（延迟分地区数据）并入对应的测试记录
  const detailed = tests.filter((t) => t.brand === b.nameZh);
  const testRecords = (b.testRecords || []).map((r) => {
    const d = detailed.find((t) => t.date && r.date && t.date.startsWith(r.date) && t.time_window === r.timeWindow)
      || (r.label.includes('客户端节点延迟图') ? detailed.find((t) => t.label === '宽带节点测速图') : null);
    const isLatencyChart = r.label.includes('客户端节点延迟图');
    const provider = d?.provider === '品牌方提供' || r.label.includes('品牌方')
      ? '品牌方提供'
      : '资料库登记（站长记录）';
    return {
      kind: isLatencyChart ? 'client-latency' : r.label.includes('连通性') || r.label.includes('检测') ? 'connectivity' : 'speedtest',
      label: r.label,
      provider,
      date: clean(d?.date) || clean(r.date),
      timeWindow: clean(r.timeWindow),
      location: clean(r.location) || clean(d?.location),
      content: clean(r.content),
      headline: clean(r.headline),
      metric: clean(d?.metric),
      protocol: clean(d?.protocol),
      regions: d?.regions || null,
      summary: d?.summary || null,
      timeouts: d?.timeouts || [],
      evidence: '原始截图未随本站项目提供',
      verified: false,
    };
  });

  const ov = OVERRIDES[slug] || {};
  const supplements = [];
  // 资料库“别名”一栏（2026-12-14 版起提取）与 overrides.json 中的别名
  const extraAliases = [...(b.aliases || []), ...(ov.aliases || [])];
  // nameEnPriority：站长确认英文名以品牌标志为准，资料库里的另一种写法改作别名
  if (ov.nameEn && (!b.nameEn || ov.nameEnPriority)) {
    if (b.nameEn && b.nameEn !== ov.nameEn) extraAliases.push(b.nameEn);
    b.nameEn = ov.nameEn;
    supplements.push(`英文名：${ov.source}`);
  }
  // 站长补充的缺失字段：overrides.json 中 "fields": { "成立时间": { "value": "...", "source": "..." } }
  const FIELD_SETTERS = {
    成立时间: (v) => (b.founded = v),
    协议: (v) => (b.protocols = Array.isArray(v) ? v : String(v).split(/[、,，/]\s*/).filter(Boolean)),
    倍率: (v) => (b.multiplier = v),
    支持系统: (v) => (b.platforms = v),
    折扣: (v) => (b.coupon = { ...(b.coupon || {}), discount: v }),
    适用套餐: (v) => (b.coupon = { ...(b.coupon || {}), appliesTo: v }),
    客服渠道: (v) => (b.support = v),
    退款: (v) => (b.refund = v),
    付款方式: (v) => (b.payment = v),
    试用: (v) => (b.trial = v),
  };
  const filled = new Set();
  for (const [field, item] of Object.entries(ov.fields || {})) {
    const set = FIELD_SETTERS[field];
    if (!set || !item || item.value === undefined || item.value === '' || !item.source) {
      console.warn(`跳过 ${slug} 的“${field}”：缺少值或来源`);
      continue;
    }
    set(item.value);
    filled.add(field);
    supplements.push(`${field}：${item.source}`);
  }
  const missing = (b.missingFields || []).filter((f) => !(f === '英文名' && b.nameEn) && !filled.has(f));
  const out = {
    slug,
    sourceOrder: b.order,
    name: override.name || b.nameZh,
    fullName: override.fullName || null,
    aliases: [...new Set([...(override.aliases || []), ...extraAliases])].filter((a) => a !== (override.name || b.nameZh)),
    nameEn: clean(b.nameEn),
    logo: LOGO_DATA[slug]?.icon ?? null,
    affiliateUrl: b.affLink,
    relationship: 'affiliate',
    founded: clean(b.founded),
    positioning: clean(b.positioning),
    network: {
      regions: b.regions || [],
      nodeCount: clean(b.nodeCount),
      nodeNote: clean(b.nodeNote),
      lineType: clean(b.lineType),
      protocols: b.protocols || [],
      multiplier: clean(b.multiplier),
    },
    clients: {
      devices: clean(b.devices),
      platforms: clean(b.platforms),
      usage: noteOf(b.clientNotes, '使用方式'),
      clashImport: noteOf(b.clientNotes, '可导入 Clash'),
      thirdParty: noteOf(b.clientNotes, '第三方客户端'),
      subscriptionAccess: noteOf(b.clientNotes, '订阅链接获取'),
      notes: b.clientNotes || [],
    },
    plans: (b.plans || []).map((p) => ({
      group: p.group,
      name: p.name,
      trafficGB: p.trafficGB,
      trafficUnit: p.trafficUnit, // month | 30days | total
      prices: p.prices, // 原价（未用优惠码）；键：month quarter halfyear year twoyear threeyear once
      note: clean(p.note),
    })),
    discountRules: clean(b.discountRules),
    trafficRules: b.trafficRules || [],
    services: {
      streaming: clean(b.streaming),
      ai: clean(b.ai),
      caveat: clean(b.unlockCaveat),
    },
    coupon: b.coupon && b.coupon.code
      ? {
          code: b.coupon.code,
          discount: clean(b.coupon.discount),
          appliesTo: clean(b.coupon.appliesTo),
          excludes: clean(b.coupon.excludes),
          howTo: clean(b.coupon.howTo),
        }
      : null,
    support: {
      channels: clean(b.support),
      hours: clean(b.supportHours),
      refund: clean(b.refund),
      trial: clean(b.trial),
      payment: clean(b.payment),
    },
    strengths: b.strengths || [],
    suitableFor: b.suitableFor || [],
    limitations: b.statedLimitations || [],
    testRecords,
    missingFields: missing,
    dataStatus: {
      level: missing.length === 0 ? '资料完整' : missing.length <= 3 ? '基本完整' : '部分缺失',
      checkedAt: ov.checkedAt || CHECKED_AT,
      source: SOURCE_NAME,
      note: ov.checkedNote || '价格与品牌资料为站长于 2026-12-14 核对的版本；本站未逐项向品牌官网二次核对，测试类数据未经本站复核。',
      supplements,
    },
  };
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n', 'utf8');
  written++;
}

console.log(`providers: ${brands.length} 家；写入 ${written}，跳过 ${skipped}（已存在，用 --force 覆盖）`);
