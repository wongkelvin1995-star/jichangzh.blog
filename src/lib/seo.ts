// SEO 元数据的统一入口：静态页面的 Title / H1 / Description 全部来自 src/data/seo/pages.json，
// 页面自己不写标题，避免多个页面出现重复或互相竞争的标题。
import pagesRaw from '../data/seo/pages.json';
import site from '../data/site.json';
import { providerCount } from './providers';

export interface PageMeta {
  url: string;
  type: string;
  label: string;
  keyword: string;
  aux: string[];
  intent: string;
  title: string;
  h1: string;
  description: string;
  anchors: string[];
  related: string[];
  index: boolean;
  updated: string;
}

const DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 1–99 的中文数字，例如 34 → 三十四 */
export function cnNumber(n: number): string {
  if (n < 10) return DIGITS[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return (tens === 1 ? '' : DIGITS[tens]) + '十' + (ones ? DIGITS[ones] : '');
}

// 品牌数量一律取自实际收录数量，不写死 34
const fill = (s: string) => s.replaceAll('{N_CN}', cnNumber(providerCount)).replaceAll('{N}', String(providerCount));

export const pages: PageMeta[] = (pagesRaw as PageMeta[]).map((p) => ({
  ...p,
  title: fill(p.title),
  h1: fill(p.h1),
  description: fill(p.description),
}));
const byUrl = new Map(pages.map((p) => [p.url, p]));

export function pageMeta(url: string): PageMeta {
  const p = byUrl.get(url);
  if (!p) throw new Error(`pages.json 中没有登记 URL: ${url}`);
  return p;
}
export const hasPage = (url: string) => byUrl.has(url);
export const labelOf = (url: string) => byUrl.get(url)?.label ?? url;
export const abs = (path: string) => site.url + path;
export const isoDate = (d: Date | string) => (typeof d === 'string' ? d : d.toISOString().slice(0, 10));
/** 带时区的 ISO 8601（内容日期按北京时间零点记） */
export const isoDateTime = (d: Date | string) => `${isoDate(d)}T00:00:00+08:00`;

export interface Crumb {
  name: string;
  url: string;
}
const SECTION_PARENT: Record<string, string> = {
  tier: '/ranking/',
  topic: '',
  guide: '',
  security: '',
  risk: '/risk/',
};
export function crumbsFor(url: string, extra?: Crumb[]): Crumb[] {
  const out: Crumb[] = [{ name: '首页', url: '/' }];
  if (url === '/') return out;
  if (extra) return [...out, ...extra];
  const meta = byUrl.get(url);
  if (meta) {
    const parent = SECTION_PARENT[meta.type];
    if (parent && parent !== url) out.push({ name: labelOf(parent), url: parent });
    out.push({ name: meta.label, url });
  }
  return out;
}
