import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const testRoot = join(root, 'tests');
const files = [];
await collect(testRoot, files);

const args = ['--test'];
if (process.argv.includes('--coverage')) args.push('--experimental-test-coverage');
args.push(...files.filter((file) => file.endsWith('.test.mjs')).sort());

const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
process.exit(result.status ?? 1);

async function collect(directory, output) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path, output);
    if (entry.isFile()) output.push(path);
  }
}
