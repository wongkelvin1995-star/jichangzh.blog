// 站内搜索的静态索引（构建时生成）。
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { pages } from '../lib/seo';
import { providers, providerPath } from '../lib/providers';
import { publishedRecords } from '../lib/risk';

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles');
  const items = [
    ...pages.filter((p) => p.index).map((p) => ({ t: p.h1, u: p.url, k: [p.keyword, ...p.aux].join(' '), c: p.label })),
    ...providers.map((p) => ({
      t: `${p.name}品牌档案`,
      u: providerPath(p.slug),
      k: [p.name, p.fullName, p.nameEn, ...p.aliases, p.slug, p.network.lineType].filter(Boolean).join(' '),
      c: '品牌档案',
    })),
    ...articles.map((a) => ({ t: a.data.title, u: `/articles/${a.id}/`, k: `${a.data.keyword} ${a.data.description}`, c: a.data.category })),
    ...publishedRecords.map((r) => ({ t: `${r.name}（风险记录）`, u: `/risk/#${r.id}`, k: [r.name, ...r.aliases, r.eventType].join(' '), c: '风险档案' })),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
