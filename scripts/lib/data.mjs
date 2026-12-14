// 审计与报告脚本共用的数据读取与价格换算（与 src/lib/providers.ts 的口径一致）。
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const readJson = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));

export function loadProviders(root) {
  const dir = join(root, 'src', 'data', 'providers');
  const editorial = readJson(join(root, 'src', 'data', 'rankings', 'editorial.json'));
  const rank = new Map(editorial.ranking.map((e) => [e.slug, e.rank]));
  const logos = readJson(join(root, 'src', 'data', 'brand-logos.json')).logos;
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson(join(dir, f)))
    .map((p) => ({ ...p, logo: logos[p.slug]?.icon ?? null, logoBanner: logos[p.slug]?.banner ?? null, logoOg: logos[p.slug]?.og ?? null }))
    .sort((a, b) => (rank.get(a.slug) ?? 999) - (rank.get(b.slug) ?? 999) || a.slug.localeCompare(b.slug));
}

const isCustom = (p) => /独享|定制/.test(p.group) || /独享|定制/.test(p.name);
export const recurringPlans = (p) => p.plans.filter((x) => (x.trafficUnit === 'month' || x.trafficUnit === '30days') && !isCustom(x));
export const oncePlans = (p) => p.plans.filter((x) => x.trafficUnit === 'total' && typeof x.prices.once === 'number');
export const perGb = (price, gb, cycles = 1) => (gb && gb > 0 ? price / (gb * cycles) : null);

export function entryMonthly(p) {
  const list = recurringPlans(p).filter((x) => typeof x.prices.month === 'number');
  if (!list.length) return null;
  const plan = [...list].sort((a, b) => a.prices.month - b.prices.month)[0];
  return { plan, price: plan.prices.month, gb: plan.trafficGB, perGb: perGb(plan.prices.month, plan.trafficGB) };
}
export function cheapestAnnual(p) {
  const list = recurringPlans(p).filter((x) => typeof x.prices.year === 'number');
  if (!list.length) return null;
  const plan = [...list].sort((a, b) => a.prices.year - b.prices.year)[0];
  return { plan, yearPrice: plan.prices.year, perMonth: plan.prices.year / 12, gb: plan.trafficGB, perGb: perGb(plan.prices.year, plan.trafficGB, 12) };
}
export function median(nums) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
export const fmt = (n, d = 2) => (n === null || n === undefined ? '-' : Number(n).toFixed(d).replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m)));

/** 遍历 dist 下全部 HTML 页面，返回 { url, file } */
export function listHtmlPages(distDir) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.html')) {
        const rel = relative(distDir, full).split(sep).join('/');
        const url = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel;
        out.push({ url, file: full });
      }
    }
  };
  if (existsSync(distDir)) walk(distDir);
  return out.sort((a, b) => a.url.localeCompare(b.url));
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
export const stripTags = (html) => decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** 从一个 HTML 页面里抽取 SEO 相关字段（不依赖第三方解析库） */
export function parsePage(html) {
  const pick = (re) => {
    const m = html.match(re);
    return m ? decode(m[1].trim()) : null;
  };
  const all = (re) => [...html.matchAll(re)].map((m) => m);
  const metaContent = (name, attr = 'name') => {
    const tag = html.match(new RegExp(`<meta[^>]*${attr}=["']${name}["'][^>]*>`, 'i'));
    if (!tag) return null;
    const c = tag[0].match(/content=["']([^"']*)["']/i);
    return c ? decode(c[1]) : null;
  };
  const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
  const main = mainMatch ? mainMatch[0] : '';
  const articleMatch = html.match(/<div[^>]*data-content[^>]*>[\s\S]*?<\/div>\s*<!--\/content-->/i);
  return {
    title: pick(/<title>([\s\S]*?)<\/title>/i),
    description: metaContent('description'),
    robots: metaContent('robots'),
    canonical: (html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) || [])[1] || null,
    ogTitle: metaContent('og:title', 'property'),
    ogDescription: metaContent('og:description', 'property'),
    ogUrl: metaContent('og:url', 'property'),
    ogImage: metaContent('og:image', 'property'),
    lang: (html.match(/<html[^>]*lang=["']([^"']+)["']/i) || [])[1] || null,
    h1: all(/<h1[^>]*>([\s\S]*?)<\/h1>/gi).map((m) => stripTags(m[1])),
    h2: all(/<h2[^>]*>([\s\S]*?)<\/h2>/gi).map((m) => stripTags(m[1])),
    links: all(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi).map((m) => ({
      href: decode(m[1]),
      text: stripTags(m[2]),
      rel: (m[0].match(/rel=["']([^"']*)["']/i) || [])[1] || '',
      tag: m[0],
    })),
    images: all(/<img\s[^>]*>/gi).map((m) => ({
      src: (m[0].match(/src=["']([^"']+)["']/i) || [])[1] || '',
      alt: (m[0].match(/alt=["']([^"']*)["']/i) || [null, null])[1],
      hasSize: /width=/.test(m[0]) && /height=/.test(m[0]),
      tag: m[0],
    })),
    jsonld: all(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi).map((m) => m[1]),
    mainText: stripTags(main),
    contentText: stripTags(articleMatch ? articleMatch[0] : main),
    hasViewport: /<meta[^>]*name=["']viewport["']/i.test(html),
    tables: all(/<table[\s\S]*?<\/table>/gi).map((m) => m[0]),
    html,
  };
}
