import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const roots = ['wiki/business', 'wiki/technical'];
const products = 'MINFACTORY|MINADVENT|MINPOKER|MINRPG|MINRPS|MINSPLIT';
const types = 'REQ|V|ADR|QS|R|TD|O';
const candidate = new RegExp('\\b(?:' + products + ')-(?:' + types + ')-[0-9]+\\b', 'gi');
const canonical = new RegExp('^(?:' + products + ')-(?:' + types + ')-(?:[0-9]{3,})$');
const errors = [];
const definitions = new Map();
const documents = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.name.endsWith('.md')) documents.push({ path, lines: (await readFile(path, 'utf8')).split(/\\r?\\n/) });
  }
}

for (const root of roots) await walk(root);
for (const { path, lines } of documents) {
  const product = path.split(/[\\\\/]/)[2]?.toUpperCase();
  const file = path.split(/[\\\\/]/).at(-1);
  let fenced = false;
  for (const [index, line] of lines.entries()) {
    if (/^\\s*(?:```|~~~)/.test(line)) { fenced = !fenced; continue; }
    if (fenced) continue;
    const match = line.match(/^(?:- \\*\\*|#{2,6}\\s+(?:\\d+(?:\\.\\d+)*\\s+)?(?:\\*\\*)?|\\|\\s*(?:\\*\\*)?)(MIN[A-Z]+-[A-Z]+-\\d+)\\b/i);
    if (!match) continue;
    const id = match[1];
    const type = id.split('-')[1];
    const isDefinition =
      (file === '03-specific-requirements.md' && type === 'REQ' && /^- \\*\\*/.test(line)) ||
      (file === '04-verification.md' && type === 'V' && /^\\|/.test(line)) ||
      (file === '09-architecture-decisions.md' && type === 'ADR' && /^#/.test(line)) ||
      (file === '10-quality-requirements.md' && type === 'QS' && /^\\|/.test(line)) ||
      (file === '11-risks-and-technical-debt.md' && ['R', 'TD', 'O'].includes(type) && /^\\|/.test(line));
    if (!isDefinition) continue;
    const location = path + ':' + (index + 1);
    if (!canonical.test(id) || Number(id.split('-')[2]) === 0 || !id.startsWith(product + '-')) errors.push(location + ': invalid definition ' + id);
    if (definitions.has(id)) errors.push(location + ': duplicate ' + id + ' (first: ' + definitions.get(id) + ')');
    else definitions.set(id, location);
  }
}
for (const { path, lines } of documents) {
  let fenced = false;
  for (const [index, line] of lines.entries()) {
    if (/^\\s*(?:```|~~~)/.test(line)) { fenced = !fenced; continue; }
    if (fenced) continue;
    // Markdown anchor fragments are generated lowercase and are not ID references.
    const prose = line.replace(/\\]\([^)]*\\)/g, ']');
    const location = path + ':' + (index + 1);
    const matches = [...prose.matchAll(candidate)];
    for (const m of matches) {
      const id = m[0];
      if (!canonical.test(id) || Number(id.split('-')[2]) === 0) errors.push(location + ': invalid ID ' + id);
      else if (!definitions.has(id)) errors.push(location + ': unknown ID ' + id);
    }
    for (let i = 1; i < matches.length; i++) {
      const a = matches[i - 1], b = matches[i];
      if (!/^\\s*(?:–|—|bis|\\.\\.|-)\\s*$/.test(prose.slice(a.index + a[0].length, b.index))) continue;
      const [ap, at, an] = a[0].split('-'), [bp, bt, bn] = b[0].split('-');
      if (ap !== bp || at !== bt || Number(an) > Number(bn) || Number(bn) - Number(an) > 10000) { errors.push(location + ': invalid range ' + a[0] + ' to ' + b[0]); continue; }
      for (let n = Number(an); n <= Number(bn); n++) {
        const id = ap + '-' + at + '-' + String(n).padStart(an.length, '0');
        if (!definitions.has(id)) errors.push(location + ': missing range ID ' + id);
      }
    }
  }
}
if (errors.length) {
  console.error(errors.join('\\n'));
  process.exitCode = 1;
} else {
  console.log('Validated ' + definitions.size + ' documentation IDs across ' + documents.length + ' Markdown files.');
}
