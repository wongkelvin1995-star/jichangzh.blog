// 处理测速图：按 src/data/speedtests.json 的清单，从 source-materials 生成发布用图片，
// 并把实际尺寸写回清单（页面输出 <img> 时写明宽高，避免布局抖动）。
//   正文版：宽 900px（public/images/speedtests/<id>.webp）
//   原图版：宽不超过 1400px（public/images/speedtests/<id>-full.webp）
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const listFile = join(root, 'src', 'data', 'speedtests.json');
const data = JSON.parse(readFileSync(listFile, 'utf8'));
const outDir = join(root, 'public', 'images', 'speedtests');
mkdirSync(outDir, { recursive: true });

for (const it of data.items) {
  const src = join(root, it.source);
  const meta = await sharp(src).metadata();
  const fullW = Math.min(1400, meta.width);
  const inlineW = Math.min(900, meta.width);
  const full = await sharp(src).resize({ width: fullW }).webp({ quality: 82 }).toFile(join(outDir, `${it.id}-full.webp`));
  const inline = await sharp(src).resize({ width: inlineW }).webp({ quality: 78 }).toFile(join(outDir, `${it.id}.webp`));
  it.image = `/images/speedtests/${it.id}.webp`;
  it.width = inline.width;
  it.height = inline.height;
  it.fullImage = `/images/speedtests/${it.id}-full.webp`;
  it.fullWidth = full.width;
  it.fullHeight = full.height;
  console.log(`${it.id}: ${inline.width}x${inline.height} ${Math.round(statSync(join(outDir, `${it.id}.webp`)).size / 1024)}KB / full ${full.width}x${full.height} ${Math.round(statSync(join(outDir, `${it.id}-full.webp`)).size / 1024)}KB`);
}
writeFileSync(listFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
