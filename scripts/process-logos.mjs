// 处理品牌标志：按 src/data/brand-logos.json 从 source-materials/logos/2026-12-12/ 生成
//   方形图标  public/images/brands/<slug>-logo-icon.webp（160×160，用于表格、卡片、侧栏）
//   横幅      public/images/brands/<slug>-logo.webp（宽不超过 800px，用于品牌档案页顶部）
//   分享图    public/images/og/<slug>.jpg（1200×630，用于 og:image，供 Bing 与社交平台预览）
// 并把生成文件的路径与尺寸写回 brand-logos.json（页面输出 <img> 时写明宽高）。
// 另生成 reports/logo-contact-sheet.png，便于人工检查裁切效果。
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const listFile = join(root, 'src', 'data', 'brand-logos.json');
const data = JSON.parse(readFileSync(listFile, 'utf8'));
const srcDir = join(root, 'source-materials', 'logos', '2026-12-12');
const brandDir = join(root, 'public', 'images', 'brands');
const ogDir = join(root, 'public', 'images', 'og');
mkdirSync(brandDir, { recursive: true });
mkdirSync(ogDir, { recursive: true });

/** 取图片左上角附近的颜色作为补边背景，避免透明或白边 */
async function bgColor(src, light) {
  if (light) return { r: 255, g: 255, b: 255, alpha: 1 };
  const { data: px } = await sharp(src).extract({ left: 2, top: 2, width: 6, height: 6 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < px.length; i += 3) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
  const n = px.length / 3;
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), alpha: 1 };
}
const box = ([left, top, width, height], meta) => ({
  left: Math.max(0, left),
  top: Math.max(0, top),
  width: Math.min(width, meta.width - Math.max(0, left)),
  height: Math.min(height, meta.height - Math.max(0, top)),
});

const icons = [];
for (const [slug, it] of Object.entries(data.logos)) {
  const src = join(srcDir, it.file);
  const meta = await sharp(src).metadata();
  const bg = it.bg ?? (await bgColor(src, it.light));

  // 方形图标
  const iconBuf = await sharp(src).extract(box(it.iconBox, meta)).resize(160, 160, { fit: 'contain', background: bg }).flatten({ background: bg }).webp({ quality: 85 }).toBuffer();
  const iconPath = join(brandDir, `${slug}-logo-icon.webp`);
  writeFileSync(iconPath, iconBuf);
  icons.push(iconBuf);

  // 横幅
  let banner;
  if (it.compose) {
    const parts = await Promise.all(it.compose.parts.map(async (p) => ({ input: await sharp(src).extract(box(p.box, meta)).toBuffer(), left: p.left, top: p.top })));
    banner = sharp({ create: { width: it.compose.width, height: it.compose.height, channels: 3, background: bg } }).composite(parts);
    banner = sharp(await banner.png().toBuffer());
  } else {
    banner = sharp(src);
    if (it.bannerBox) banner = banner.extract(box(it.bannerBox, meta));
  }
  const bMeta = await sharp(await banner.clone().png().toBuffer()).metadata();
  const bWidth = Math.min(800, bMeta.width);
  const bannerOut = await banner.clone().resize({ width: bWidth }).webp({ quality: 82 }).toFile(join(brandDir, `${slug}-logo.webp`));

  // 分享图：1200×630，横幅居中
  const fit = await banner.clone().resize(1080, 470, { fit: 'inside' }).png().toBuffer();
  const fitMeta = await sharp(fit).metadata();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: bg } })
    .composite([{ input: fit, left: Math.round((1200 - fitMeta.width) / 2), top: Math.round((630 - fitMeta.height) / 2) }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(join(ogDir, `${slug}.jpg`));

  it.icon = `/images/brands/${slug}-logo-icon.webp`;
  it.iconSize = 160;
  it.banner = `/images/brands/${slug}-logo.webp`;
  it.bannerWidth = bannerOut.width;
  it.bannerHeight = bannerOut.height;
  it.og = `/images/og/${slug}.jpg`;
  console.log(`${slug}: icon ${Math.round(statSync(iconPath).size / 1024)}KB, banner ${bannerOut.width}x${bannerOut.height} ${Math.round(bannerOut.size / 1024)}KB, og ${Math.round(statSync(join(ogDir, `${slug}.jpg`)).size / 1024)}KB`);
}
writeFileSync(listFile, JSON.stringify(data, null, 2) + '\n', 'utf8');

// 裁切检查总览图：6 列
const cols = 6;
const cell = 170;
const rows = Math.ceil(icons.length / cols);
await sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: '#ffffff' } })
  .composite(icons.map((b, i) => ({ input: b, left: (i % cols) * cell + 5, top: Math.floor(i / cols) * cell + 5 })))
  .png()
  .toFile(join(root, 'reports', 'logo-contact-sheet.png'));
console.log('reports/logo-contact-sheet.png');
