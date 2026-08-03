import { access, readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const excludedDirectories = new Set(['.git', '.worktrees', 'node_modules', 'reference']);
const excludedPaths = new Set([
  'ARCHITECTURE.md',
  'INSPIRATION.md',
  'MARKET.md',
  'PRODUCT.md',
  'RESEARCH.md',
  'docs/compatibility.md',
  'docs/evaluation.md',
  'docs/plans',
  'docs/product-decision.md',
  'docs/reference-audit.md',
]);
const markdownFiles = [];
const errors = [];

await collect(root);

for (const file of markdownFiles) {
  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const rawTarget = match[1].split(/\s+["']/)[0];
    if (/^(?:https?:|mailto:|#)/.test(rawTarget)) continue;
    const target = decodeURIComponent(rawTarget.split('#')[0]);
    try {
      await access(resolve(dirname(file), target));
    } catch {
      errors.push(`${file.slice(root.length + 1)}: missing link target ${rawTarget}`);
    }
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`Markdown links valid: ${markdownFiles.length} files checked.`);

async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && excludedDirectories.has(entry.name)) continue;
    const path = join(directory, entry.name);
    const relativePath = relative(root, path).replaceAll('\\', '/');
    if (excludedPaths.has(relativePath)) continue;
    if (entry.isDirectory()) await collect(path);
    if (entry.isFile() && entry.name.endsWith('.md')) markdownFiles.push(path);
  }
}
