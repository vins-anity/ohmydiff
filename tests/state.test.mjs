import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createState, readState, TASK_STATUS, transition, writeStateAtomic } from '../core/state.mjs';

const now = '2026-08-03T00:00:00.000Z';

test('state moves through defense, mutation, review, and completion', () => {
  let state = createState({ repositoryRoot: '/tmp/project', host: 'fixture' });
  state = transition(state, 'require-defense', { consequence: 'medium', taskId: 'task-1', now });
  assert.equal(state.task.status, TASK_STATUS.DEFENSE_REQUIRED);

  state = transition(state, 'pass-defense', { now });
  state = transition(state, 'mutate', { fingerprint: 'first', now });
  assert.equal(state.task.status, TASK_STATUS.REVIEW_REQUIRED);

  state = transition(state, 'pass-review', { fingerprint: 'first', now });
  assert.equal(state.task.status, TASK_STATUS.OWNED);

  state = transition(state, 'complete', { now });
  assert.equal(state.task, null);
});

test('later mutation marks an owned review stale', () => {
  let state = createState({ repositoryRoot: '/tmp/project' });
  state = transition(state, 'require-defense', { consequence: 'high', taskId: 'task-2', now });
  state = transition(state, 'bypass-defense', { now });
  state = transition(state, 'mutate', { fingerprint: 'first', now });
  state = transition(state, 'pass-review', { fingerprint: 'first', now });
  state = transition(state, 'mutate', { fingerprint: 'second', now });

  assert.equal(state.task.status, TASK_STATUS.REVIEW_REQUIRED);
  assert.equal(state.task.review.status, 'stale');
  assert.equal(state.task.review.fingerprint, 'second');
});

test('atomic state write round-trips valid JSON', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'ohmydiff-test-'));
  const file = join(directory, 'state.json');
  const state = createState({ repositoryRoot: directory });

  try {
    await writeStateAtomic(file, state);
    assert.deepEqual(await readState(file), state);
    assert.match(await readFile(file, 'utf8'), /"schemaVersion": 1/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('invalid transitions fail clearly', () => {
  const state = createState({ repositoryRoot: '/tmp/project' });
  assert.throws(() => transition(state, 'pass-review', { fingerprint: 'x' }), /idle/);
});
