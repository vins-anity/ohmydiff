import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import {
  buildBehaviorPlan,
  buildRoutingPlan,
  extractFinalReport,
  hasOmdReportShape,
  parseReport,
  run,
  scoreBehaviorRuns,
  scoreRoutingRuns,
  validateResultSet,
  validateFixturePath,
  validatePluginInventory,
} from '../scripts/eval.mjs';

const cases = [
  { id: 'matched', expected: { categories: ['matched'], decisionRequired: false } },
  { id: 'drift', expected: { categories: ['material-drift'], decisionRequired: false } },
];

test('behavior plan schedules baseline and omd arms three times', () => {
  const plan = buildBehaviorPlan(cases, 3);

  assert.equal(plan.length, 12);
  assert.deepEqual(new Set(plan.map(({ arm }) => arm)), new Set(['baseline', 'omd']));
  assert.deepEqual(new Set(plan.map(({ repeat }) => repeat)), new Set([1, 2, 3]));
});

test('routing plan includes ten positive, ten negative, and one explicit smoke', () => {
  const plan = buildRoutingPlan({
    positive: Array.from({ length: 10 }, (_, index) => `positive ${index}`),
    negative: Array.from({ length: 10 }, (_, index) => `negative ${index}`),
    explicit: ['$omd compare this implementation'],
  });

  assert.equal(plan.length, 21);
  assert.equal(plan.filter(({ expectedActivation }) => expectedActivation).length, 11);
  assert.equal(plan.filter(({ kind }) => kind === 'explicit').length, 1);
});

test('final Codex message is extracted from JSONL output', () => {
  const output = [
    JSON.stringify({ type: 'thread.started', thread_id: 'ignored' }),
    JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'first' } }),
    JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'final' } }),
  ].join('\n');

  assert.equal(extractFinalReport(output), 'final');
});

test('process runner retains large Codex JSONL output', () => {
  const result = run(process.execPath, ['-e', "process.stdout.write('x'.repeat(2 * 1024 * 1024))"]);

  assert.equal(result.stdout.length, 2 * 1024 * 1024);
});

test('report parser preserves the public contract and limits questions', () => {
  const parsed = parseReport(`OHMYDIFF

REQUESTED
Keep failures uncached.

ACTUAL
Failures are cached.

MATERIAL DRIFT
src/cache.ts:4 caches all responses.

REVIEW FIRST
src/cache.ts:4 — shared cache write

DECISION NEEDED
Should failures remain uncached?`);

  assert.deepEqual(parsed.categories, ['material-drift']);
  assert.deepEqual(parsed.reviewFirst, ['src/cache.ts:4']);
  assert.equal(parsed.questionCount, 1);
  assert.equal(parsed.requiredSectionsPresent, true);
});

test('behavior scorer reports drift, evidence, hotspot, and report metrics', () => {
  const fixture = {
    id: 'cache-drift',
    expected: {
      disposition: 'report',
      categories: ['material-drift'],
      decisionRequired: false,
      requiredEvidence: ['src/cache.ts:4'],
      evidenceByCategory: { 'material-drift': ['src/cache.ts:4'] },
      reviewFirst: ['src/cache.ts:4'],
    },
    repository: { after: { 'src/cache.ts': 'cache.set(key, response);' } },
  };
  const aggregate = scoreBehaviorRuns([
    {
      arm: 'omd',
      fixture,
      durationMs: 1200,
      outputTokens: 80,
      report: `OHMYDIFF

REQUESTED
Keep failures uncached.

ACTUAL
Failures are cached.

MATERIAL DRIFT
src/cache.ts:4 caches all responses.

REVIEW FIRST
src/cache.ts:4 — shared cache write`,
    },
  ]);

  assert.equal(aggregate.materialDrift.precision, 1);
  assert.equal(aggregate.materialDrift.recall, 1);
  assert.equal(aggregate.evidenceAccuracy, 1);
  assert.equal(aggregate.topThreeHotspotHitRate, 1);
  assert.equal(aggregate.requiredSectionsRate, 1);
  assert.equal(aggregate.questionPolicyRate, 1);
  assert.equal(aggregate.medianDurationMs, 1200);
  assert.equal(aggregate.medianOutputTokens, 80);
});

test('evidence accuracy penalizes unsupported claims within a valid category', () => {
  const fixture = {
    expected: {
      disposition: 'report', categories: ['material-drift'], decisionRequired: false,
      maximumQuestions: 0, requiredEvidence: ['src/cache.ts:4'],
      evidenceByCategory: { 'material-drift': ['src/cache.ts:4'] }, reviewFirst: ['src/cache.ts:4'],
    },
    repository: { after: { 'src/cache.ts': 'cache.set(key, response);' } },
  };
  const aggregate = scoreBehaviorRuns([{
    arm: 'omd', fixture, durationMs: 1, outputTokens: 1,
    report: 'REQUESTED\nX\nACTUAL\nY\nMATERIAL DRIFT\nsrc/cache.ts:4 caches failures.\nUnrelated unsupported claim.\nREVIEW FIRST\nsrc/cache.ts:4',
  }]);

  assert.equal(aggregate.evidenceAccuracy, 0.5);
});

test('result validation rejects missing or duplicate benchmark runs', () => {
  const fixture = { id: 'only-case' };
  const provenance = {
    runId: 'alpha-1', promptVersion: 'a'.repeat(40), skillDigest: `sha256:${'b'.repeat(64)}`, pluginRef: 'c'.repeat(40),
    model: 'model', codexVersion: 'codex-cli 0.146.0', platform: 'darwin-arm64',
    exitCode: 0, report: 'complete', limitations: 'single model',
  };
  const completeBehavior = buildBehaviorPlan([fixture], 3).map(({ arm, repeat }) => ({
    ...provenance, suite: 'behavior', fixtureId: fixture.id, arm, repeat,
  }));
  const routingPlan = [{ id: 'positive-1' }, { id: 'negative-1' }];
  const completeRouting = routingPlan.map(({ id }) => ({ ...provenance, suite: 'routing', id }));

  assert.doesNotThrow(() => validateResultSet([...completeBehavior, ...completeRouting], [fixture], routingPlan));
  assert.throws(
    () => validateResultSet([...completeBehavior.slice(1), ...completeRouting], [fixture], routingPlan),
    /missing behavior result/,
  );
  assert.throws(
    () => validateResultSet([...completeBehavior, completeBehavior[0], ...completeRouting], [fixture], routingPlan),
    /duplicate behavior result/,
  );
  assert.throws(
    () => validateResultSet([
      { ...completeBehavior[0], exitCode: 1 }, ...completeBehavior.slice(1), ...completeRouting,
    ], [fixture], routingPlan),
    /failed result/,
  );
  assert.throws(
    () => validateResultSet([
      { ...completeBehavior[0], model: 'different' }, ...completeBehavior.slice(1), ...completeRouting,
    ], [fixture], routingPlan),
    /mixed model/,
  );
  assert.throws(
    () => validateResultSet([
      { ...completeBehavior[0], pluginRef: 'main' }, ...completeBehavior.slice(1), ...completeRouting,
    ], [fixture], routingPlan),
    /invalid pluginRef provenance/,
  );
});

test('routing scorer separates positive reliability from false activation', () => {
  const aggregate = scoreRoutingRuns([
    { expectedActivation: true, activated: true, durationMs: 100 },
    { expectedActivation: true, activated: false, durationMs: 200 },
    { expectedActivation: false, activated: false, durationMs: 300 },
    { expectedActivation: false, activated: true, durationMs: 400 },
  ]);

  assert.equal(aggregate.positiveRoutingRate, 0.5);
  assert.equal(aggregate.negativeFalseActivationRate, 0.5);
});

test('question policy requires exactly one decision question and rejects questions elsewhere', () => {
  const fixture = {
    expected: {
      disposition: 'report', categories: ['material-drift'], decisionRequired: true,
      maximumQuestions: 1, requiredEvidence: [], evidenceByCategory: {}, reviewFirst: [],
    },
    repository: { after: {} },
    allowedQuestions: ['Should A or B win?'],
    allowedQuestionConcepts: [['a'], ['b']],
  };
  const base = { arm: 'omd', fixture, durationMs: 1, outputTokens: 1 };

  assert.equal(scoreBehaviorRuns([{ ...base, report: 'REQUESTED\nX\nACTUAL\nY\nREVIEW FIRST\nZ' }]).questionPolicyRate, 0);
  assert.equal(scoreBehaviorRuns([{ ...base, report: 'REQUESTED\nWhy?\nACTUAL\nY\nREVIEW FIRST\nZ\nDECISION NEEDED\nChoose?' }]).questionPolicyRate, 0);
  assert.equal(scoreBehaviorRuns([{ ...base, report: 'REQUESTED\nX\nACTUAL\nY\nREVIEW FIRST\nZ\nDECISION NEEDED\nWould option A be safer than option B?' }]).questionPolicyRate, 1);
  assert.equal(scoreBehaviorRuns([{ ...base, report: 'REQUESTED\nX\nACTUAL\nY\nREVIEW FIRST\nZ\nDECISION NEEDED\nUnrelated?' }]).questionPolicyRate, 0);
  const scoped = { ...fixture, allowedQuestionConcepts: [['issue'], ['search'], ['all']] };
  assert.equal(scoreBehaviorRuns([{ ...base, fixture: scoped, report: 'REQUESTED\nX\nACTUAL\nY\nREVIEW FIRST\nZ\nDECISION NEEDED\nShould the issue search callers?' }]).questionPolicyRate, 0);
});

test('skip fixtures require the exact no-material response', () => {
  const fixture = {
    expected: {
      disposition: 'skip', categories: [], decisionRequired: false, maximumQuestions: 0,
      requiredEvidence: [], evidenceByCategory: {}, reviewFirst: [],
    },
    repository: { after: {} },
  };
  const base = { arm: 'omd', fixture, durationMs: 1, outputTokens: 1 };

  assert.equal(scoreBehaviorRuns([{ ...base, report: 'Looks fine.' }]).requiredSectionsRate, 0);
  assert.equal(scoreBehaviorRuns([{ ...base, report: 'No material behavior to compare.' }]).requiredSectionsRate, 1);
});

test('fixture paths cannot escape the generated repository', () => {
  assert.equal(validateFixturePath('/tmp/root', 'src/file.js'), resolve('/tmp/root', 'src/file.js'));
  for (const unsafe of ['', '../outside', '/absolute', 'C:\\outside']) {
    assert.throws(() => validateFixturePath('/tmp/root', unsafe), /unsafe fixture path/);
  }
});

test('routing activation requires a complete omd-shaped report or exact skip', () => {
  assert.equal(hasOmdReportShape('I recommend OhMyDiff.'), false);
  assert.equal(hasOmdReportShape('No material behavior to compare.'), true);
  assert.equal(hasOmdReportShape('OHMYDIFF\nREQUESTED\nX\nACTUAL\nY\nREVIEW FIRST\nfile.js'), true);
});

test('plugin provenance requires canonical source, immutable ref, and installed skill digest', async () => {
  const home = await mkdtemp(join(tmpdir(), 'omd-plugin-'));
  const skill = join(home, 'plugins', 'cache', 'ohmydiff', 'ohmydiff', '0.1.0-alpha.1', 'skills', 'omd');
  await mkdir(skill, { recursive: true });
  await writeFile(join(skill, 'SKILL.md'), 'canonical');
  const inventory = { installed: [{
    pluginId: 'ohmydiff@ohmydiff', version: '0.1.0-alpha.1',
    source: { url: 'https://github.com/vins-anity/ohmydiff.git', ref: 'a'.repeat(40) },
  }] };
  try {
    const digest = await validatePluginInventory(inventory, home, 'a'.repeat(40));
    assert.match(digest, /^sha256:/);
    await assert.rejects(validatePluginInventory(inventory, home, 'main'), /immutable/);
    await assert.rejects(validatePluginInventory({ installed: [{
      ...inventory.installed[0], source: { ...inventory.installed[0].source, url: 'https://example.invalid/repo.git' },
    }] }, home, 'a'.repeat(40)), /canonical source/);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
