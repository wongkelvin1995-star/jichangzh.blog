// Sitemap：只收录可索引、返回 200、使用自身规范地址的页面。
// lastmod 取内容的实际更新日期，不取构建时间。品牌档案与测速页附带图片条目（image sitemap），
// 便于搜索引擎发现品牌标志与测速图。
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import site from '../data/site.json';
import { pages, isoDate } from '../lib/seo';
import { providers, providerPath, brandLogo } from '../lib/providers';
import { caseRecords, casePath } from '../lib/risk';
import { speedtests } from '../lib/speedtests';

interface Img {
  loc: string;
  title: string;
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async () => {
  const topics = [...(await getCollection('topics')), ...(await getCollection('risk'))];
  const topicUpdated = new Map(topics.map((t) => [t.data.url, isoDate(t.data.updated)]));
  const articles = await getCollection('articles');
  const urls: { loc: string; lastmod: string; images?: Img[] }[] = [
    ...pages.filter((p) => p.index).map((p) => ({
      loc: p.url,
      lastmod: topicUpdated.get(p.url) ?? p.updated,
      images: p.url === '/topics/stable-nodes/' ? speedtests.map((s) => ({ loc: s.fullImage, title: s.title })) : undefined,
    })),
    ...providers.map((p) => {
      const bl = brandLogo(p.slug);
      const imgs: Img[] = bl ? [{ loc: bl.banner, title: `${p.name}${bl.en ? `（${bl.en}）` : ''}品牌标志` }] : [];
      for (const s of speedtests.filter((x) => x.slug === p.slug)) imgs.push({ loc: s.fullImage, title: s.title });
      return { loc: providerPath(p.slug), lastmod: site.providersUpdated ?? site.launched, images: imgs };
    }),
    ...articles.map((a) => ({ loc: `/articles/${a.id}/`, lastmod: isoDate(a.data.updatedDate) })),
    ...caseRecords.map((r) => ({ loc: casePath(r), lastmod: r.checkedAt })),
  ];
  const seen = new Set<string>();
  const body = urls
    .filter((u) => (seen.has(u.loc) ? false : (seen.add(u.loc), true)))
    .map((u) => {
      const imgs = (u.images ?? []).map((i) => `\n    <image:image>\n      <image:loc>${site.url}${i.loc}</image:loc>\n      <image:title>${esc(i.title)}</image:title>\n    </image:image>`).join('');
      return `  <url>\n    <loc>${site.url}${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>${imgs}\n  </url>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
