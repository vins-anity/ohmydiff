import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildBehaviorPlan,
  extractFinalReport,
  parseReport,
  scoreBehaviorRuns,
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

test('final Codex message is extracted from JSONL output', () => {
  const output = [
    JSON.stringify({ type: 'thread.started', thread_id: 'ignored' }),
    JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'first' } }),
    JSON.stringify({ type: 'item.completed', item: { type: 'agent_message', text: 'final' } }),
  ].join('\n');

  assert.equal(extractFinalReport(output), 'final');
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
      reviewFirst: ['src/cache.ts:4'],
    },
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
