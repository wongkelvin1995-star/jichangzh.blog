// 测速图资料清单的读取入口（数据见 src/data/speedtests.json）。
import data from '../data/speedtests.json';

export interface SpeedMetric {
  node: string;
  server: string;
  time: string;
  download: number;
  upload: number;
  latency: number;
  jitter: number;
  loss: string;
  streaming: string;
  gaming: string;
  video: string;
}
export interface SpeedtestItem {
  id: string;
  slug: string;
  kind: 'client-latency' | 'speedtest';
  title: string;
  date: string;
  timeWindow: string;
  timezone: string;
  region: string;
  device: string;
  tool: string;
  line: string;
  origin: string;
  confirmed: string;
  limits: string;
  alt: string;
  image: string;
  width: number;
  height: number;
  fullImage: string;
  fullWidth: number;
  fullHeight: number;
  metrics?: SpeedMetric[];
  featured: boolean;
}

export const speedtestNote: string = data.note;
export const speedtestReceivedAt: string = data.receivedAt;
const startMinutes = (w: string) => {
  const m = w.match(/^(\d{1,2}):(\d{2})/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : 9999;
};
/** 全部测速图：客户端延迟图按时段先后排列，测速汇总图放在最后 */
export const speedtests: SpeedtestItem[] = (data.items as SpeedtestItem[]).slice().sort((a, b) => {
  if (a.kind !== b.kind) return a.kind === 'client-latency' ? -1 : 1;
  return startMinutes(a.timeWindow) - startMinutes(b.timeWindow);
});
export const speedtestsFor = (slug: string) => speedtests.filter((s) => s.slug === slug);
export const featuredSpeedtest = speedtests.find((s) => s.featured) ?? null;
export const speedtestAnchor = (s: SpeedtestItem) => `st-${s.id}`;
