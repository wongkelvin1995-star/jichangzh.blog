import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 专题、指南、安全页的正文。Title / H1 / Description 不在这里，统一登记在 src/data/seo/pages.json。
const longform = z.object({
  url: z.string().startsWith('/').endsWith('/'),
  lede: z.string().min(20),
  /** 可选：标题下方的“本页要点”，用于说明核心范围与关键数字 */
  highlights: z.array(z.string()).optional(),
  updated: z.coerce.date(),
});

const topics = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/topics' }),
  schema: longform,
});

const risk = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/risk' }),
  schema: longform,
});

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string().min(40),
    category: z.enum([
      '年度横评与网络研究',
      '线路与IP知识',
      '价格与套餐研究',
      '客户端与使用知识',
      '风险观察与防欺骗',
      '年度知识总结',
    ]),
    keyword: z.string(),
    publishDate: z.coerce.date(),
    updatedDate: z.coerce.date(),
    related: z.array(z.string()).default([]),
  }),
});

export const collections = { topics, risk, articles };
