// npm run audit：依次执行全部审计，汇总写入 reports/audit-summary.json
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { auditSeo, auditContent, auditLinks, auditProviders, auditRisk, loadSite, printResult } from './lib/audits.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = loadSite(root);
const results = [auditSeo, auditLinks, auditContent, auditProviders, auditRisk].map((f) => f(root, site));
mkdirSync(join(root, 'reports'), { recursive: true });
let ok = true;
for (const r of results) {
  writeFileSync(join(root, 'reports', `audit-${r.name}.json`), JSON.stringify(r, null, 2) + '\n', 'utf8');
  ok = printResult(r) && ok;
}
const summary = {
  at: new Date().toISOString(),
  passed: ok,
  results: results.map((r) => ({ name: r.name, errors: r.errors.length, warnings: r.warnings.length })),
};
writeFileSync(join(root, 'reports', 'audit-summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log('\n汇总：' + summary.results.map((r) => `${r.name} ${r.errors}✗/${r.warnings}!`).join('  '));
process.exitCode = ok ? 0 : 1;
