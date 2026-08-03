import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const packageManifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const pluginManifest = JSON.parse(await readFile(resolve(root, '.codex-plugin/plugin.json'), 'utf8'));

if (packageManifest.version !== pluginManifest.version) {
  console.error(`Version mismatch: package=${packageManifest.version}, plugin=${pluginManifest.version}`);
  process.exit(1);
}

if (packageManifest.license !== pluginManifest.license) {
  console.error(`License mismatch: package=${packageManifest.license}, plugin=${pluginManifest.license}`);
  process.exit(1);
}

console.log(`Metadata aligned at ${packageManifest.version}.`);
