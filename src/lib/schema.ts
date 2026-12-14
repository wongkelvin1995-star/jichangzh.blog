// JSON-LD 结构化数据构造函数。只输出页面上真实可见的信息：
// 不输出 AggregateRating / Review / 评分数量，不输出未确认的作者属性。
import site from '../data/site.json';
import { abs, isoDateTime, type Crumb } from './seo';

const ORG_ID = abs('/#organization');
const SITE_ID = abs('/#website');
const PERSON_ID = abs(site.author.path + '#person');

export const organization = () => ({
  '@type': 'Organization',
  '@id': ORG_ID,
  name: site.name,
  alternateName: site.nameEn,
  url: abs('/'),
  logo: { '@type': 'ImageObject', url: abs(site.logo) },
});

export const website = () => ({
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: abs('/'),
  name: site.name,
  alternateName: site.nameEn,
  inLanguage: site.lang,
  publisher: { '@id': ORG_ID },
});

export const person = (description?: string, knowsAbout?: string[]) => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: site.author.name,
  alternateName: site.author.nameEn,
  url: abs(site.author.path),
  image: abs(site.author.avatar),
  ...(description ? { description } : {}),
  ...(knowsAbout ? { knowsAbout } : {}),
});

export const breadcrumbList = (url: string, crumbs: Crumb[]) => ({
  '@type': 'BreadcrumbList',
  '@id': abs(url) + '#breadcrumb',
  itemListElement: crumbs.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: c.name,
    item: abs(c.url),
  })),
});

export function webPage(opts: {
  url: string;
  title: string;
  description: string;
  type?: string;
  modified?: string;
  published?: string;
  mainEntity?: object;
}) {
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': abs(opts.url) + '#webpage',
    url: abs(opts.url),
    name: opts.title,
    description: opts.description,
    inLanguage: site.lang,
    isPartOf: { '@id': SITE_ID },
    breadcrumb: { '@id': abs(opts.url) + '#breadcrumb' },
    ...(opts.published ? { datePublished: isoDateTime(opts.published) } : {}),
    ...(opts.modified ? { dateModified: isoDateTime(opts.modified) } : {}),
    ...(opts.mainEntity ? { mainEntity: opts.mainEntity } : {}),
  };
}

export const itemList = (url: string, name: string, items: { name: string; url: string }[]) => ({
  '@type': 'ItemList',
  '@id': abs(url) + '#itemlist',
  name,
  numberOfItems: items.length,
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    url: abs(it.url),
  })),
});

export function article(opts: {
  url: string;
  headline: string;
  description: string;
  published: string;
  modified: string;
  type?: 'Article' | 'BlogPosting';
}) {
  return {
    '@type': opts.type ?? 'BlogPosting',
    '@id': abs(opts.url) + '#article',
    mainEntityOfPage: { '@id': abs(opts.url) + '#webpage' },
    headline: opts.headline,
    description: opts.description,
    inLanguage: site.lang,
    datePublished: isoDateTime(opts.published),
    dateModified: isoDateTime(opts.modified),
    author: { '@id': PERSON_ID },
    editor: { '@id': PERSON_ID },
    publisher: { '@id': ORG_ID },
    image: [abs(site.ogImage)],
  };
}

export const faqPage = (url: string, items: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  '@id': abs(url) + '#faq',
  mainEntity: items.map((it) => ({
    '@type': 'Question',
    name: it.q,
    acceptedAnswer: { '@type': 'Answer', text: it.a },
  })),
});

export const graph = (...nodes: (object | null | undefined | false)[]) => ({
  '@context': 'https://schema.org',
  '@graph': nodes.filter(Boolean),
});
