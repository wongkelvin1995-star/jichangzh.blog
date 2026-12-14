// npm run report:missing —— 按站长 MD 的栏目，列出每家品牌还缺的资料，写入 docs/BRAND-MISSING-FIELDS.md
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProviders } from './lib/data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ps = loadProviders(root).sort((a, b) => a.sourceOrder - b.sourceOrder);
const today = new Date().toISOString().slice(0, 10);

// MD 中的栏目与字段名（与 MD 现有写法一致）
const SECTIONS = [
  ['一、基本信息', ['英文名', '成立时间']],
  ['二、线路与节点', ['协议', '倍率']],
  ['五、设备与客户端', ['支持系统']],
  ['七、优惠码', ['折扣', '适用套餐']],
  ['八、客服与防骗', ['客服渠道', '退款', '试用', '付款方式']],
];
const gapsOf = (p) => {
  const g = new Set(p.missingFields);
  if (p.coupon && !p.coupon.appliesTo) g.add('适用套餐');
  if (p.coupon && !p.coupon.discount) g.add('折扣');
  return g;
};
const need = ps.map((p) => ({ p, g: gapsOf(p) })).filter((x) => x.g.size);
const noTests = ps.filter((p) => !p.testRecords.length);
const noLogo = ps.filter((p) => !p.logo);
const count = new Map();
for (const { g } of need) for (const f of g) count.set(f, (count.get(f) || 0) + 1);

const L = [];
L.push('# 品牌资料待补清单（按 MD 栏目）');
L.push('');
L.push(`> 由 \`npm run report:missing\` 生成于 ${today}，依据当前品牌数据。共 ${need.length} 家需要补资料；其余 ${ps.length - need.length} 家的 MD 资料已齐全。`);
L.push('> 填写方法：在 MD 里对应品牌的对应栏目下，按现有格式加一行“- 字段名：内容”，例如“- 付款方式：支付宝、USDT”。交回新版 MD 后，补充内容会导入网站，资料状态自动更新。');
L.push('> 只写能确认的内容；确实不提供的，也可以如实写“无”（例如“- 试用：无免费试用”），这同样算补齐。');
L.push('');
L.push('## 各字段缺失家数');
L.push('');
L.push('| 字段 | 所在栏目 | 缺失家数 |');
L.push('|---|---|---|');
for (const [sec, fields] of SECTIONS) for (const f of fields) if (count.get(f)) L.push(`| ${f} | ${sec} | ${count.get(f)} |`);
L.push('');
L.push('## 逐家清单（按排名）');
L.push('');
L.push('| 排名 | 品牌 | 当前状态 | ' + SECTIONS.map(([s]) => s).join(' | ') + ' |');
L.push('|---|---|---|' + SECTIONS.map(() => '---').join('|') + '|');
for (const { p, g } of need) {
  const cells = SECTIONS.map(([, fields]) => fields.filter((f) => g.has(f)).join('、') || '—');
  L.push(`| ${String(p.sourceOrder).padStart(2, '0')} | ${p.name} | ${p.dataStatus.level} | ${cells.join(' | ')} |`);
}
L.push('');
L.push('## 可选：测速记录');
L.push('');
L.push(`以下 ${noTests.length} 家目前没有任何测速或延迟记录：${noTests.map((p) => p.name).join('、')}。`);
L.push('');
L.push('有的话可以补充，每条需要：测试日期与时段、地点或网络（如“上海电信”）、使用的工具或客户端、截图原图，以及由谁测试（站长自测或品牌方提供）。没有记录也不影响资料状态，页面会如实写“暂无测试记录”。');
L.push('');
L.push('## 暂不处理');
L.push('');
L.push(`- 品牌标志：${noLogo.map((p) => p.name).join('、')} 共 ${noLogo.length} 家暂无标志，等拿到后再补，目前页面显示品牌名首字。`);
L.push('');
writeFileSync(join(root, 'docs', 'BRAND-MISSING-FIELDS.md'), L.join('\n'), 'utf8');
console.log(`需要补资料 ${need.length} 家；字段：${[...count].map(([f, n]) => `${f} ${n}`).join('，')}；无测速 ${noTests.length}；无标志 ${noLogo.length}`);
