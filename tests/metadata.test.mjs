import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('plugin metadata points to the canonical skill directory', async () => {
  const plugin = JSON.parse(await readFile(new URL('../.codex-plugin/plugin.json', import.meta.url), 'utf8'));
  const packageManifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

  assert.equal(plugin.skills, './skills/');
  assert.equal(plugin.version, packageManifest.version);
  assert.equal(plugin.license, 'MIT');
});

test('local marketplace exposes the root plugin without duplicating skills', async () => {
  const marketplace = JSON.parse(
    await readFile(new URL('../.agents/plugins/marketplace.json', import.meta.url), 'utf8'),
  );

  assert.equal(marketplace.plugins.length, 1);
  assert.equal(marketplace.plugins[0].name, 'ohmydiff');
  assert.equal(marketplace.plugins[0].source.path, './');
});
