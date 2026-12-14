// 58 题 FAQ 的统一入口：每个问题只在一个页面（host）上展示，避免多页重复同一批问答。
export interface FaqItem {
  id: string;
  category: string;
  q: string;
  a: string;
  host: string;
}
const mods = import.meta.glob<{ default: FaqItem[] }>('../data/faq.json', { eager: true });
export const faqAll: FaqItem[] = Object.values(mods)[0]?.default ?? [];
export const faqFor = (host: string) => faqAll.filter((f) => f.host === host);
export const faqCategories = [...new Set(faqAll.map((f) => f.category))];
