// npm run audit:links
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
import { auditLinks, loadSite, printResult } from './lib/audits.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = auditLinks(root, loadSite(root));
mkdirSync(join(root, 'reports'), { recursive: true });
writeFileSync(join(root, 'reports', 'audit-links.json'), JSON.stringify(r, null, 2) + '\n', 'utf8');
process.exitCode = printResult(r) ? 0 : 1;
