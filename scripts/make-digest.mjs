// 生成 docs/DATA-DIGEST.md：给内容撰写者使用的品牌数据摘要。
// 数字全部由 src/data/providers/*.json 计算得出，不含任何手工填写的数值。
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProviders, entryMonthly, cheapestAnnual, oncePlans, median, fmt } from './lib/data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ps = loadProviders(root);
const L = [];
const add = (s = '') => L.push(s);

add('# 品牌数据摘要（DATA-DIGEST）');
add();
add('> 由 `node scripts/make-digest.mjs` 从 `src/data/providers/*.json` 生成。资料为站长 2026-12-14 核对的版本；所有价格均为未用优惠码的原价。');
add('> 撰写内容时只能引用这里或品牌 JSON 中的数字，并注明“据本站资料库（2026-12-14 核对）”。测试类记录均为品牌方提供或资料库登记，本站未复核，不得写成本站实测。');
add();
add(`收录品牌：${ps.length} 家；套餐总数：${ps.reduce((n, p) => n + p.plans.length, 0)} 个。`);
add();

add('## 一、价格（常规周期套餐，不含独享/定制）');
add();
add('| 品牌 | slug | 最低月付 | 对应流量 | 月付每GB | 最低年付（套餐名） | 年付折月 | 年付每周期流量 | 年付每GB | 一次性流量包 | 优惠码 |');
add('|---|---|---|---|---|---|---|---|---|---|---|');
for (const p of ps) {
  const m = entryMonthly(p);
  const a = cheapestAnnual(p);
  const once = oncePlans(p).map((x) => `${x.name} ${x.trafficGB}GB ¥${x.prices.once}`).join('；') || '无';
  add(
    `| ${p.name} | ${p.slug} | ${m ? '¥' + m.price : '无月付'} | ${m ? m.gb + 'GB/月' : '-'} | ${m ? fmt(m.perGb, 3) : '-'} | ${a ? '¥' + a.yearPrice + '（' + a.plan.name + '）' : '无'} | ${a ? '¥' + fmt(a.perMonth, 2) : '-'} | ${a ? a.gb + 'GB' : '-'} | ${a ? fmt(a.perGb, 3) : '-'} | ${once} | ${p.coupon ? p.coupon.code + '（' + (p.coupon.discount || '折扣未注明') + '）' : '无'} |`,
  );
}
add();
const mp = ps.map((p) => entryMonthly(p)?.price).filter((x) => typeof x === 'number');
const mg = ps.map((p) => entryMonthly(p)?.perGb).filter((x) => typeof x === 'number');
const am = ps.map((p) => cheapestAnnual(p)?.perMonth).filter((x) => typeof x === 'number');
const ay = ps.map((p) => cheapestAnnual(p)?.yearPrice).filter((x) => typeof x === 'number');
add(`- 有月付套餐的品牌：${mp.length} 家；最低月付的最小值 ¥${Math.min(...mp)}、中位数 ¥${fmt(median(mp), 2)}、最大值 ¥${Math.max(...mp)}。`);
add(`- 月付入门套餐每GB成本：最小 ¥${fmt(Math.min(...mg), 3)}、中位数 ¥${fmt(median(mg), 3)}、最大 ¥${fmt(Math.max(...mg), 3)}。`);
add(`- 有年付套餐的品牌：${am.length} 家；最低年付价的最小值 ¥${Math.min(...ay)}、中位数 ¥${fmt(median(ay), 2)}、最大值 ¥${Math.max(...ay)}；折月中位数 ¥${fmt(median(am), 2)}。`);
const yCount = {};
for (const y of ay) yCount[y] = (yCount[y] || 0) + 1;
add(`- 最低年付价的分布：${Object.entries(yCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => `¥${k}×${v}家`).join('、')}。`);
add();

add('## 二、线路、协议与节点');
add();
add('| 品牌 | 成立时间 | 线路类型（资料原文） | 协议 | 节点数 | 地区数 | 倍率 |');
add('|---|---|---|---|---|---|---|');
for (const p of ps) {
  add(`| ${p.name} | ${p.founded || '暂无资料'} | ${p.network.lineType || '暂无资料'} | ${p.network.protocols.join('、') || '暂无资料'} | ${p.network.nodeCount || '暂无资料'} | ${p.network.regions.length} | ${p.network.multiplier || '暂无资料'} |`);
}
add();
const iepl = ps.filter((p) => /IEPL/i.test(p.network.lineType || ''));
const iplc = ps.filter((p) => /IPLC/i.test(p.network.lineType || ''));
const both = ps.filter((p) => /IEPL/i.test(p.network.lineType || '') && /IPLC/i.test(p.network.lineType || ''));
add(`- 线路资料提到 IEPL 的品牌 ${iepl.length} 家，提到 IPLC 的 ${iplc.length} 家，两者都提到的 ${both.length} 家。`);
const fy = {};
for (const p of ps) {
  const y = (p.founded || '').match(/20\d{2}/)?.[0] || '未注明';
  fy[y] = (fy[y] || 0) + 1;
}
add(`- 成立年份分布：${Object.entries(fy).sort().map(([k, v]) => `${k} 年 ${v} 家`.replace('未注明 年', '未注明')).join('、')}。`);
const proto = {};
for (const p of ps) for (const x of p.network.protocols) proto[x] = (proto[x] || 0) + 1;
add(`- 协议出现次数：${Object.entries(proto).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} 家`).join('、')}；未注明协议的 ${ps.filter((p) => !p.network.protocols.length).length} 家。`);
add();

add('## 三、客户端、订阅与售后');
add();
add('| 品牌 | 设备数 | 支持系统 | 可导入Clash | 订阅链接获取 | 试用 | 退款 | 付款方式 |');
add('|---|---|---|---|---|---|---|---|');
for (const p of ps) {
  add(`| ${p.name} | ${p.clients.devices || '暂无资料'} | ${p.clients.platforms || '暂无资料'} | ${p.clients.clashImport || '暂无资料'} | ${p.clients.subscriptionAccess || '暂无资料'} | ${p.support.trial || '暂无资料'} | ${p.support.refund || '暂无资料'} | ${p.support.payment || '暂无资料'} |`);
}
add();
const needCS = ps.filter((p) => /客服/.test(p.clients.subscriptionAccess || ''));
add(`- 订阅链接需要联系客服获取或开通的品牌：${needCS.length} 家（共 ${ps.length} 家）。`);
add(`- 资料写明“不限设备”的品牌：${ps.filter((p) => /不限/.test(p.clients.devices || '')).length} 家。`);
add();

add('## 四、流量规则（资料原文摘录）');
add();
for (const p of ps) add(`- **${p.name}**：${p.trafficRules.join('；') || '暂无资料'}`);
add();

add('## 五、品牌宣称支持的流媒体与 AI 服务（品牌宣称，可用性不作保证）');
add();
for (const p of ps) add(`- **${p.name}**：流媒体——${p.services.streaming || '暂无资料'}；AI——${p.services.ai || '暂无资料'}`);
add();

add('## 六、测试记录（均未经本站复核）');
add();
add('| 品牌 | 类型 | 提供方 | 日期 | 时段 | 摘要 |');
add('|---|---|---|---|---|---|');
for (const p of ps) {
  for (const r of p.testRecords) {
    const s = r.summary ? `${r.summary.nodes} 个节点中 ${r.summary.responded} 个有响应，平均 ${r.summary.avg} ms，最低 ${r.summary.min} ms，最高 ${r.summary.max} ms` : (r.headline || '').replace(/\|/g, '／');
    add(`| ${p.name} | ${r.label} | ${r.provider} | ${r.date || '未注明'} | ${r.timeWindow || '未注明'} | ${s} |`);
  }
}
add();
add('说明：标为“宽带节点实测图”的六份记录是品牌方提供的客户端节点延迟截图的整理稿，只显示客户端到节点入口的延迟（ms），不含带宽、下载速度与丢包；测试地区、运营商与设备均未注明，原始截图未随项目提供。');
add();

add('## 七、各品牌定位、适用人群与已知限制');
add();
for (const p of ps) {
  add(`### ${p.name}（${p.slug}）`);
  add(`- 定位：${p.positioning || '暂无资料'}`);
  add(`- 适用人群：${p.suitableFor.join('、') || '暂无资料'}`);
  add(`- 已知限制：${p.limitations.join('；') || '资料中未列出'}`);
  add(`- 缺失字段：${p.missingFields.join('、') || '无'}`);
  add();
}

mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs', 'DATA-DIGEST.md'), L.join('\n') + '\n', 'utf8');
console.log(`docs/DATA-DIGEST.md 已生成（${L.length} 行）`);
