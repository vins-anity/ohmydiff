import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { extname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const files = [];

for (const directory of ['core', 'scripts', 'tests']) {
  await collect(join(root, directory), files);
}

for (const file of files.filter((candidate) => extname(candidate) === '.mjs')) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    process.exitCode = 1;
  }
}

if (!process.exitCode) console.log(`Source syntax valid: ${files.length} files checked.`);

async function collect(directory, output) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path, output);
    if (entry.isFile()) output.push(path);
  }
}
