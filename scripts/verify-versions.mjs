import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const packageManifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const manifestPaths = [
  '.codex-plugin/plugin.json',
  '.cursor-plugin/plugin.json',
  '.claude-plugin/plugin.json',
  '.github/plugin/plugin.json',
  'gemini-extension.json',
  'plugin.json',
];
const errors = [];

for (const manifestPath of manifestPaths) {
  const manifest = JSON.parse(await readFile(resolve(root, manifestPath), 'utf8'));
  if (manifest.version !== packageManifest.version) {
    errors.push(`${manifestPath}: version ${manifest.version} does not match package ${packageManifest.version}`);
  }
  if (manifest.license !== packageManifest.license) {
    errors.push(`${manifestPath}: license ${manifest.license} does not match package ${packageManifest.license}`);
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exit(1);
}

console.log(`Metadata aligned at ${packageManifest.version} across ${manifestPaths.length} plugins.`);
