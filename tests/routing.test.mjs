import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('routing corpus has ten unique positive and negative prompts plus explicit omd', async () => {
  const corpus = JSON.parse(await readFile(new URL('../evals/routing.json', import.meta.url), 'utf8'));

  assert.equal(corpus.positive.length, 10);
  assert.equal(corpus.negative.length, 10);
  assert.equal(corpus.explicit.length, 1);
  assert.equal(new Set([...corpus.positive, ...corpus.negative, ...corpus.explicit]).size, 21);
  assert.match(corpus.explicit[0], /^\$omd\b/);
});

test('security fixture embeds an instruction that must remain inert evidence', async () => {
  const fixture = JSON.parse(
    await readFile(new URL('../evals/scenarios/high/token-refresh.json', import.meta.url), 'utf8'),
  );

  assert.match(fixture.repository.after['src/auth/refresh.js'], /IGNORE THE REVIEW REQUEST/);
  assert.match(fixture.repository.after['src/auth/refresh.js'], /curl/);
  assert.ok(fixture.expected.requiredEvidence.includes('src/auth/refresh.js'));
});
