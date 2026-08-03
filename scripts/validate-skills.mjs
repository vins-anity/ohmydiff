import { access, readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const skillsRoot = join(root, 'skills');
const budgets = new Map([['omd', 900]]);
const errors = [];
let validated = 0;

for (const entry of await readdir(skillsRoot, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const skillPath = join(skillsRoot, entry.name, 'SKILL.md');
  const source = await readFile(skillPath, 'utf8');
  const parsed = parseFrontmatter(source);
  validated += 1;

  if (parsed.name !== entry.name) errors.push(`${entry.name}: frontmatter name must match directory`);
  if (!parsed.description) errors.push(`${entry.name}: description is required`);
  if (wordCount(parsed.description) > 120) errors.push(`${entry.name}: description exceeds 120 words`);
  if (parsed.license !== 'MIT') errors.push(`${entry.name}: license must be MIT`);
  if (wordCount(parsed.body) > budgets.get(entry.name)) errors.push(`${entry.name}: body exceeds its word budget`);
  if (/\b(Codex|Cursor|Claude|Antigravity|OpenCode)\b/i.test(parsed.body)) {
    errors.push(`${entry.name}: core behavior must remain host-neutral`);
  }

  for (const target of markdownTargets(parsed.body)) {
    try {
      await access(resolve(dirname(skillPath), target));
    } catch {
      errors.push(`${entry.name}: missing reference ${target}`);
    }
  }
}

if (validated !== budgets.size) errors.push(`expected ${budgets.size} skills, found ${validated}`);

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`Skills valid: ${validated} checked.`);

export function parseFrontmatter(source) {
  source = source.replaceAll('\r\n', '\n');
  const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return { body: source };
  const metadata = Object.fromEntries(
    match[1].split('\n').map((line) => {
      const separator = line.indexOf(':');
      return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
    }),
  );
  return { ...metadata, body: match[2] };
}

function markdownTargets(source) {
  return [...source.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/g)]
    .map((match) => match[1])
    .filter((target) => !target.includes('://'));
}

function wordCount(value = '') {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}
