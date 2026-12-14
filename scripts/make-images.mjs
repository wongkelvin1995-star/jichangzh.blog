// 生成站点自有图形：Open Graph 分享图、站点标志与 favicon。
// 只使用站名与年度主题文字，不含任何品牌标志、价格或评分。
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
mkdirSync(join(pub, 'images'), { recursive: true });
const font = "'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif";

const mark = (x, y, s) => `
  <g transform="translate(${x},${y}) scale(${s / 40})">
    <rect width="40" height="40" rx="6" fill="#B38B42"/>
    <path d="M8 26h24M11 26l9-14 9 14M16 20h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#142D4C"/>
  <rect y="600" width="1200" height="30" fill="#B38B42"/>
  ${mark(80, 80, 96)}
  <text x="200" y="128" font-family="${font}" font-size="56" font-weight="700" fill="#FFFFFF">机场综合</text>
  <text x="200" y="166" font-family="${font}" font-size="24" fill="#C9D3E0" letter-spacing="2">Airport Comprehensive Review</text>
  <text x="80" y="330" font-family="${font}" font-size="64" font-weight="700" fill="#FFFFFF">2026 年度机场综合横评</text>
  <text x="80" y="410" font-family="${font}" font-size="34" fill="#F3DFB4">品牌资料库 · 价格比较 · 风险预警档案</text>
  <text x="80" y="540" font-family="${font}" font-size="26" fill="#C9D3E0">jichangzh.blog</text>
</svg>`;

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 40 40">
  <rect width="40" height="40" rx="6" fill="#B38B42"/>
  <path d="M8 26h24M11 26l9-14 9 14M16 20h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(join(pub, 'images', 'og-default.png'));
await sharp(Buffer.from(logo)).resize(512, 512).png().toFile(join(pub, 'images', 'logo.png'));
await sharp(Buffer.from(logo)).resize(180, 180).png().toFile(join(pub, 'apple-touch-icon.png'));
writeFileSync(join(pub, 'favicon.svg'), logo.replace('width="512" height="512" ', ''), 'utf8');
console.log('images: og-default.png, logo.png, apple-touch-icon.png, favicon.svg');
