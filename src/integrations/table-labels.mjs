// Astro 集成：构建完成后，为全站表格的每个单元格写入 data-label（取自表头），
// 使窄屏下的“卡片式表格”能显示栏目名。内容本身不变，没有 JavaScript 也能正常阅读。
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const strip = (s) =>
  s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
const attrEscape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function labelTables(html) {
  let count = 0;
  const out = html.replace(/<table\b[\s\S]*?<\/table>/gi, (table) => {
    const thead = table.match(/<thead\b[\s\S]*?<\/thead>/i);
    if (!thead) return table;
    const headRow = thead[0].match(/<tr\b[\s\S]*?<\/tr>/i);
    if (!headRow) return table;
    const labels = [];
    for (const m of headRow[0].matchAll(/<th\b([^>]*)>([\s\S]*?)<\/th>/gi)) {
      const span = parseInt((m[1].match(/colspan=["']?(\d+)/i) || [0, 1])[1], 10);
      const text = strip(m[2]);
      for (let k = 0; k < span; k++) labels.push(text);
    }
    if (!labels.length) return table;
    return table.replace(/<tbody\b[\s\S]*?<\/tbody>/gi, (tbody) =>
      tbody.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (row) => {
        let col = 0;
        return row.replace(/<(td|th)\b([^>]*)>/gi, (tag, name, attrs) => {
          const span = parseInt((attrs.match(/colspan=["']?(\d+)/i) || [0, 1])[1], 10);
          const label = labels[col];
          col += span;
          if (span > 1 || !label || /\sdata-label=/i.test(attrs)) return tag;
          count++;
          return `<${name}${attrs} data-label="${attrEscape(label)}">`;
        });
      }),
    );
  });
  return { html: out, count };
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (name.endsWith('.html')) files.push(full);
  }
  return files;
}

export default function tableLabels() {
  return {
    name: 'table-labels',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let cells = 0;
        let pages = 0;
        for (const file of walk(root)) {
          const html = readFileSync(file, 'utf8');
          if (!html.includes('<table')) continue;
          const r = labelTables(html);
          if (r.count) {
            writeFileSync(file, r.html, 'utf8');
            cells += r.count;
            pages++;
          }
        }
        logger.info(`表格栏目名：${pages} 个页面，${cells} 个单元格`);
      },
    },
  };
}
