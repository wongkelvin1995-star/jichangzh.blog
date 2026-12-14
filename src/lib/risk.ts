// 风险档案（Airport Risk Intelligence Center）的数据入口。
// 只有 published=true 且带可访问来源的记录才会出现在页面上；待核实线索不公开名称。
import data from '../data/risk/records.json';

export interface RiskSource {
  title: string;
  url: string;
  date: string;
  type: string;
}
export interface RiskRecord {
  id: string;
  name: string;
  aliases: string[];
  year: number;
  eventDate: string;
  announceDate: string;
  eventType: string;
  status: string;
  evidence: string;
  sources: RiskSource[];
  operatorResponse: string;
  laterStatus: string;
  identityNote: string;
  timeline: { date: string; text: string }[];
  checkedAt: string;
  summary: string;
  advice: string;
  relatedProvider: string | null;
  published: boolean;
}
export interface RiskLog {
  date: string;
  text: string;
}

export const STATUS: Record<string, { label: string; tone: string; desc: string }> = {
  R01: { label: '官方公告停运', tone: 'danger', desc: '运营方发布了停止服务的公告，公告原文或其存档可以查到。' },
  R02: { label: '长期失联记录', tone: 'danger', desc: '网站、面板与公告渠道长时间无法访问，且没有运营方说明。' },
  R03: { label: '运营异常观察', tone: 'watch', desc: '出现多项异常但服务未完全中断，尚不能下结论。' },
  R04: { label: '临时维护', tone: 'info', desc: '运营方说明为维护或故障，并给出了恢复预期。' },
  R05: { label: '部分恢复', tone: 'info', desc: '中断后部分功能或部分地区恢复。' },
  R06: { label: '已恢复', tone: 'ok', desc: '曾有异常记录，目前已恢复正常服务。' },
  R07: { label: '品牌迁移', tone: 'info', desc: '运营方公告更名、合并或迁移到其他品牌。' },
  R08: { label: '待进一步核实', tone: 'watch', desc: '只有单一来源或来源之间有出入，仅作线索记录。' },
  R09: { label: '特定地区业务终止', tone: 'watch', desc: '运营方公告停止向特定地区提供服务，其他地区不受影响。' },
  R10: { label: '仿冒网站风险', tone: 'danger', desc: '出现冒用该品牌名称的网站，与原品牌无关。' },
};

export const EVIDENCE: Record<string, { label: string; desc: string }> = {
  E1: { label: '官方公告原文可访问', desc: '运营方在自己的网站或官方频道发布的公告，原文目前可以打开。' },
  E2: { label: '经转述或存档的官方公告', desc: '公告原文已无法直接访问，但有他人转引的全文或网页存档。' },
  E3: { label: '多个相互独立的社区报告', desc: '两个以上互不转载的来源报告了同一事件。' },
  E4: { label: '单一社区报告', desc: '只有一个来源报告，未获得其他来源印证。' },
  E5: { label: '没有可核查来源', desc: '找不到可以打开的来源，不公开发布。' },
};

const all = (data.records as RiskRecord[]).filter((r) => r.published && r.sources.length > 0);
/** 公开发布的记录，按事件时间从新到旧 */
export const publishedRecords: RiskRecord[] = [...all].sort((a, b) => (b.eventDate || '').localeCompare(a.eventDate || ''));
export const pendingCount: number = data.pendingCount;
export const riskUpdatedAt: string = data.updatedAt;
export const riskLog: RiskLog[] = data.log as RiskLog[];
export const recordsOfYear = (year: number) => publishedRecords.filter((r) => r.year === year);
export const pendingNote: string = (data as { pendingNote?: string }).pendingNote ?? '';
/** 证据充分（官方公告原文可访问）的个案才建立独立页面 */
export const caseRecords = publishedRecords.filter((r) => r.evidence === 'E1');
export const casePath = (r: RiskRecord) => `/risk/cases/${r.id}/`;
export const recordsForProvider = (slug: string) => publishedRecords.filter((r) => r.relatedProvider === slug);
export const archivePath = (year: number) => (year === 2026 ? '/risk/' : `/risk/archive/${year}/`);
export const riskYears = [...new Set(publishedRecords.map((r) => r.year))].sort((a, b) => b - a);
