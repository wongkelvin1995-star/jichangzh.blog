// 找出品牌资料里前后不一致的标价（长周期比短周期还贵、相邻两档单价骤降），
// 页面照原样列出，并注明实际价格以结算页面为准、具体价格请向客服询问。
import { CYCLE_LABEL, CYCLE_MONTHS, yuan, type Provider } from './providers';

type RecurringCycle = keyof typeof CYCLE_MONTHS;
const ORDER: RecurringCycle[] = ['month', 'quarter', 'halfyear', 'year', 'twoyear', 'threeyear'];

export interface PriceNote {
  plan: string;
  text: string;
}

export function priceNotes(p: Provider): PriceNote[] {
  const notes: PriceNote[] = [];
  for (const pl of p.plans) {
    const cs = ORDER.filter((c) => typeof pl.prices[c] === 'number');
    const mo = pl.prices.month;
    const found: string[] = [];
    // 1) 长周期总价高于按月付同样月数的合计
    if (typeof mo === 'number') {
      for (const c of cs) {
        if (c === 'month') continue;
        const total = mo * CYCLE_MONTHS[c];
        if (pl.prices[c]! > total + 0.01) found.push(`${CYCLE_LABEL[c]} ${yuan(pl.prices[c])} 高于按月付 ${CYCLE_MONTHS[c]} 个月的 ${yuan(total)}`);
      }
    }
    // 2) 相邻两档：长周期的每月单价反而更高；或半年以内的两档单价骤降三成以上
    for (let i = 1; i < cs.length; i++) {
      const a = cs[i - 1], b = cs[i];
      const pa = pl.prices[a]! / CYCLE_MONTHS[a], pb = pl.prices[b]! / CYCLE_MONTHS[b];
      if (a !== 'month' && pb > pa * 1.005) found.push(`${CYCLE_LABEL[b]}折合每月 ${yuan(pb)}，高于${CYCLE_LABEL[a]}的每月 ${yuan(pa)}`);
      else if (CYCLE_MONTHS[b] <= 6 && pb < pa * 0.65) found.push(`${CYCLE_LABEL[b]} ${yuan(pl.prices[b])} 折合每月 ${yuan(pb)}，比${CYCLE_LABEL[a]}的每月 ${yuan(pa)} 低三成以上`);
    }
    if (found.length) notes.push({ plan: pl.name, text: found.join('；') });
  }
  return notes;
}

/** 有不一致标价的品牌与套餐名单（价格总表用） */
export function priceNoteIndex(list: Provider[]): Map<string, Set<string>> {
  const idx = new Map<string, Set<string>>();
  for (const p of list) {
    const n = priceNotes(p);
    if (n.length) idx.set(p.slug, new Set(n.map((x) => x.plan)));
  }
  return idx;
}
