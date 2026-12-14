// 站内链接标题解析：给“延伸阅读”等列表生成可读的链接文字。
import plan from '../data/seo/articles-plan.json';
import { pages } from './seo';
import { providers } from './providers';

interface PlanEntry {
  no: number;
  decision: string;
  slug?: string;
  title?: string;
  category?: string;
  keyword?: string;
  intent?: string;
  mergedInto?: string;
  planned: string;
  reason?: string;
}
export const articlePlan = plan as PlanEntry[];
export const publishedPlan = articlePlan.filter((a) => a.decision === 'publish');

const titles = new Map<string, string>();
for (const p of pages) titles.set(p.url, p.h1);
for (const a of publishedPlan) titles.set(`/articles/${a.slug}/`, a.title!);
for (const p of providers) titles.set(`/providers/${p.slug}/`, `${p.name}品牌档案`);

export const linkTitle = (url: string) => titles.get(url) ?? url;
export const linkExists = (url: string) => titles.has(url);
