// 品牌数据的唯一读取入口。所有页面与组件都从这里取品牌资料和价格换算结果，
// 不在组件里硬编码价格、节点数量或推广链接。
import editorial from '../data/rankings/editorial.json';
import logoData from '../data/brand-logos.json';

export interface BrandLogo {
  file: string;
  en: string;
  icon: string;
  iconSize: number;
  banner: string;
  bannerWidth: number;
  bannerHeight: number;
  og: string;
}
const logos = logoData.logos as Record<string, BrandLogo>;
/** 品牌标志（站长提供）；没有提供的品牌返回 null */
export const brandLogo = (slug: string): BrandLogo | null => logos[slug] ?? null;
export const logoReceivedAt: string = logoData.receivedAt;

export type Cycle = 'month' | 'quarter' | 'halfyear' | 'year' | 'twoyear' | 'threeyear' | 'once';

export interface Plan {
  group: string;
  name: string;
  trafficGB: number | null;
  trafficUnit: string; // month | 30days | total
  prices: Partial<Record<Cycle, number>>;
  note: string | null;
}

export interface LatencyRegion {
  region: string;
  nodes: number;
  responded: number;
  timeout: number;
  avg: number | null;
  min: number | null;
  max: number | null;
}

export interface TestRecord {
  kind: 'client-latency' | 'connectivity' | 'speedtest';
  label: string;
  provider: string;
  date: string | null;
  timeWindow: string | null;
  location: string | null;
  content: string | null;
  headline: string | null;
  metric: string | null;
  protocol: string | null;
  regions: LatencyRegion[] | null;
  summary: { nodes: number; responded: number; avg: number; min: number; max: number; note?: string } | null;
  timeouts: string[];
  evidence: string;
  verified: boolean;
}

export interface Provider {
  slug: string;
  sourceOrder: number;
  name: string;
  fullName: string | null;
  aliases: string[];
  nameEn: string | null;
  logo: string | null;
  affiliateUrl: string;
  relationship: string;
  founded: string | null;
  positioning: string | null;
  network: {
    regions: string[];
    nodeCount: string | null;
    nodeNote: string | null;
    lineType: string | null;
    protocols: string[];
    multiplier: string | null;
  };
  clients: {
    devices: string | null;
    platforms: string | null;
    usage: string | null;
    clashImport: string | null;
    thirdParty: string | null;
    subscriptionAccess: string | null;
    notes: string[];
  };
  plans: Plan[];
  discountRules: string | null;
  trafficRules: string[];
  services: { streaming: string | null; ai: string | null; caveat: string | null };
  coupon: { code: string; discount: string | null; appliesTo: string | null; excludes: string | null; howTo: string | null } | null;
  support: { channels: string | null; hours: string | null; refund: string | null; trial: string | null; payment: string | null };
  strengths: string[];
  suitableFor: string[];
  limitations: string[];
  testRecords: TestRecord[];
  missingFields: string[];
  dataStatus: { level: string; checkedAt: string; source: string; note: string };
}

export interface EditorialEntry {
  rank: number;
  slug: string;
  level: string;
  /** S+ / S / A+ / A；第 13–34 位不分级，为 null */
  tier: string | null;
}

const modules = import.meta.glob<{ default: Provider }>('../data/providers/*.json', { eager: true });
// 标志统一取自 brand-logos.json（品牌 JSON 里的 logo 字段不再使用）
const all: Provider[] = Object.values(modules).map((m) => ({ ...m.default, logo: logos[m.default.slug]?.icon ?? null }));

/** 全部 34 家的编辑推荐顺序（沿用站长资料库的原始排名 01–34） */
export const ranking: EditorialEntry[] = (editorial.ranking as EditorialEntry[]).slice().sort((a, b) => a.rank - b.rank);
/** TOP 12：前 12 位，带 S+ / S / A+ / A 编辑分级 */
export const top12: EditorialEntry[] = ranking.filter((e) => e.rank <= 12);
const rankOf = new Map(ranking.map((e) => [e.slug, e]));

/** 全部品牌：按编辑推荐顺序（第 1–34 位）排列；未列入排名的品牌排在最后 */
export const providers: Provider[] = [...all].sort((a, b) => {
  const ra = rankOf.get(a.slug)?.rank ?? 999;
  const rb = rankOf.get(b.slug)?.rank ?? 999;
  if (ra !== rb) return ra - rb;
  return a.slug.localeCompare(b.slug);
});

export const providerCount = providers.length;
export const topProviders: Provider[] = top12.map((e) => getProvider(e.slug));
/** 第 13 位及以后（不做编辑分级）的品牌 */
export const otherProviders: Provider[] = providers.filter((p) => !top12.some((e) => e.slug === p.slug));

export function getProvider(slug: string): Provider {
  const p = all.find((x) => x.slug === slug);
  if (!p) throw new Error(`未知品牌 slug: ${slug}`);
  return p;
}
/** 分级徽标的样式：S+ 至 A 为 TOP 12，B+ 至 E 为第 13–34 位的排名分段 */
export function tierBadgeClass(tier: string | null): string {
  if (!tier) return 'neutral';
  const map: Record<string, string> = { 'S+': 'tier-sp', S: 'tier-s', 'A+': 'tier-ap', A: 'tier-a' };
  return map[tier] ?? `tier-${tier[0].toLowerCase()}`;
}
export const bands: { id: string; from: number; to: number; name: string; ranks: string }[] = editorial.bands;
export const bandNote: string = editorial.bandNote;

export function editorialOf(slug: string): EditorialEntry | null {
  return rankOf.get(slug) ?? null;
}
export function tierProviders(tierId: string): Provider[] {
  return top12.filter((e) => e.tier === tierId).map((e) => getProvider(e.slug));
}
export const providerPath = (slug: string) => `/providers/${slug}/`;

// ---------- 价格换算（统一口径） ----------

export const CYCLE_LABEL: Record<Cycle, string> = {
  month: '月付',
  quarter: '季付',
  halfyear: '半年付',
  year: '年付',
  twoyear: '两年付',
  threeyear: '三年付',
  once: '一次性',
};
export const CYCLE_MONTHS: Record<Exclude<Cycle, 'once'>, number> = {
  month: 1,
  quarter: 3,
  halfyear: 6,
  year: 12,
  twoyear: 24,
  threeyear: 36,
};

export function yuan(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '暂无资料';
  const r = Math.round(n * 100) / 100;
  return '¥' + (Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, ''));
}
export function perGbText(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '暂无资料';
  return '¥' + n.toFixed(3) + '/GB';
}

const isCustom = (p: Plan) => /独享|定制/.test(p.group) || /独享|定制/.test(p.name);
/** 按周期重置流量的常规套餐（不含独享/定制线路，不含一次性流量包） */
export function recurringPlans(p: Provider): Plan[] {
  return p.plans.filter((x) => (x.trafficUnit === 'month' || x.trafficUnit === '30days') && !isCustom(x));
}
export function oncePlans(p: Provider): Plan[] {
  return p.plans.filter((x) => x.trafficUnit === 'total' && typeof x.prices.once === 'number');
}

/** 每 GB 成本 = 套餐实际费用 ÷ 对应周期内可使用的总流量 */
export function perGb(price: number, gbPerCycle: number | null, cycles = 1): number | null {
  if (!gbPerCycle || gbPerCycle <= 0) return null;
  return price / (gbPerCycle * cycles);
}
/** 年付折月价 = 实际年付金额 ÷ 12 */
export function annualToMonthly(yearPrice: number): number {
  return yearPrice / 12;
}
/** 单次快照的节点响应比例 = 有响应节点数 ÷ 节点总数 × 100%（不是在线率） */
export function responseRatio(responded: number, total: number): number | null {
  if (!total) return null;
  return (responded / total) * 100;
}

export interface EntryMonthly {
  plan: Plan;
  price: number;
  gb: number | null;
  perGb: number | null;
}
/** 最低月付：常规套餐里月付价最低的一档 */
export function entryMonthly(p: Provider): EntryMonthly | null {
  const list = recurringPlans(p).filter((x) => typeof x.prices.month === 'number');
  if (!list.length) return null;
  const plan = [...list].sort((a, b) => a.prices.month! - b.prices.month!)[0];
  const price = plan.prices.month!;
  return { plan, price, gb: plan.trafficGB, perGb: perGb(price, plan.trafficGB) };
}

export interface CheapestAnnual {
  plan: Plan;
  yearPrice: number;
  perMonth: number;
  gb: number | null;
  perGb: number | null;
}
/** 最低年付：常规套餐里年付价最低的一档 */
export function cheapestAnnual(p: Provider): CheapestAnnual | null {
  const list = recurringPlans(p).filter((x) => typeof x.prices.year === 'number');
  if (!list.length) return null;
  const plan = [...list].sort((a, b) => a.prices.year! - b.prices.year!)[0];
  const yearPrice = plan.prices.year!;
  return {
    plan,
    yearPrice,
    perMonth: annualToMonthly(yearPrice),
    gb: plan.trafficGB,
    perGb: perGb(yearPrice, plan.trafficGB, 12),
  };
}

/** 一次性流量包中每 GB 成本最低的一档（流量不按周期重置，单独比较） */
export function bestOncePack(p: Provider): { plan: Plan; price: number; perGb: number | null } | null {
  const list = oncePlans(p);
  if (!list.length) return null;
  const withCost = list
    .map((plan) => ({ plan, price: plan.prices.once!, perGb: perGb(plan.prices.once!, plan.trafficGB) }))
    .sort((a, b) => (a.perGb ?? 9e9) - (b.perGb ?? 9e9));
  return withCost[0];
}

/** 解析优惠码折扣：“8 折”→0.8，“85 折”→0.85；无法解析返回 null */
export function couponFactor(p: Provider): number | null {
  const text = p.coupon?.discount;
  if (!text) return null;
  const m = text.match(/(\d+(?:\.\d+)?)\s*折/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!(n > 0)) return null;
  return n >= 10 ? n / 100 : n / 10;
}
/** 优惠码是否明确适用于该套餐：只在资料写明适用范围时才计算用码价 */
export function couponApplies(p: Provider, plan: Plan): boolean {
  const c = p.coupon;
  if (!c || !couponFactor(p)) return false;
  if (c.excludes && c.excludes.includes(plan.name)) return false;
  if (c.excludes && /不限时|流量包/.test(c.excludes) && plan.trafficUnit === 'total') return false;
  if (!c.appliesTo) return false;
  // “……是否适用需联系客服核对”这类待确认的分句不算适用范围
  const scope = c.appliesTo
    .replace(/（[^）]*是否适用[^）]*）/g, '')
    .split(/[；;]/)
    .filter((s) => !/是否适用/.test(s))
    .join('；');
  if (scope.includes(plan.name)) return true;
  if (/全部|所有|全场/.test(scope)) return true;
  // 只写“常规周期套餐”时，不把同组里的小包、试用、限时体验档算进去（除非资料点名）
  if (/周期(订阅)?套餐/.test(scope) && plan.group === '周期套餐' && !/小包|试用|体验|限时/.test(plan.name)) return true;
  return false;
}

export function nodeCountNumber(p: Provider): number | null {
  const m = p.network.nodeCount?.match(/\d+/);
  return m ? parseInt(m[0], 10) : null;
}
export const hasIEPL = (p: Provider) => /IEPL/i.test(p.network.lineType ?? '');
export const hasIPLC = (p: Provider) => /IPLC/i.test(p.network.lineType ?? '');

export function foundedYear(p: Provider): number | null {
  const m = p.founded?.match(/(20\d{2})/);
  return m ? parseInt(m[1], 10) : null;
}

/** 晚高峰（20:00–23:00）时段的记录；没有则返回 null */
export function eveningRecord(p: Provider): TestRecord | null {
  return (
    p.testRecords.find((r) => {
      const m = r.timeWindow?.match(/^(\d{1,2}):/);
      if (!m) return false;
      const h = parseInt(m[1], 10);
      return h >= 20 && h < 23;
    }) ?? null
  );
}
export const latencyRecords = (p: Provider) => p.testRecords.filter((r) => r.kind === 'client-latency' && r.summary);

// ---------- 全库统计 ----------

function median(nums: number[]): number | null {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const monthlyPrices = providers.map((p) => entryMonthly(p)?.price).filter((n): n is number => typeof n === 'number');
const monthlyPerGb = providers.map((p) => entryMonthly(p)?.perGb).filter((n): n is number => typeof n === 'number');
const annualMonthly = providers.map((p) => cheapestAnnual(p)?.perMonth).filter((n): n is number => typeof n === 'number');

export const stats = {
  providerCount,
  planCount: providers.reduce((n, p) => n + p.plans.length, 0),
  withLogo: providers.filter((p) => p.logo).length,
  withMonthly: monthlyPrices.length,
  withAnnual: annualMonthly.length,
  withTestRecords: providers.filter((p) => p.testRecords.length > 0).length,
  withLatencyChart: providers.filter((p) => latencyRecords(p).length > 0).length,
  ieplCount: providers.filter(hasIEPL).length,
  iplcCount: providers.filter(hasIPLC).length,
  complete: providers.filter((p) => p.missingFields.length === 0).length,
  partial: providers.filter((p) => p.missingFields.length > 3).length,
  medianMonthly: median(monthlyPrices),
  minMonthly: monthlyPrices.length ? Math.min(...monthlyPrices) : null,
  maxMonthly: monthlyPrices.length ? Math.max(...monthlyPrices) : null,
  medianMonthlyPerGb: median(monthlyPerGb),
  medianAnnualMonthly: median(annualMonthly),
  minAnnualMonthly: annualMonthly.length ? Math.min(...annualMonthly) : null,
};

/** 在全库中的名次（从低到高，1 = 最低）；并列取相同名次 */
export function rankAmong(value: number | null | undefined, list: number[]): { rank: number; total: number } | null {
  if (value === null || value === undefined) return null;
  const rank = list.filter((v) => v < value).length + 1;
  return { rank, total: list.length };
}
export const distributions = { monthlyPrices, monthlyPerGb, annualMonthly };
