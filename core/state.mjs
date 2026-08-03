import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

export const TASK_STATUS = Object.freeze({
  DEFENSE_REQUIRED: 'defense-required',
  IMPLEMENTATION_OPEN: 'implementation-open',
  REVIEW_REQUIRED: 'review-required',
  OWNED: 'owned',
});

const CONSEQUENCES = new Set(['medium', 'high']);

export function createState({ version = '0.1.0', repositoryRoot, host = 'unknown' }) {
  if (!repositoryRoot) throw new TypeError('repositoryRoot is required');

  return {
    schemaVersion: 1,
    ohmydiffVersion: version,
    repositoryRoot: resolve(repositoryRoot),
    host,
    task: null,
  };
}

export function transition(state, event, input = {}) {
  assertState(state);
  const now = input.now ?? new Date().toISOString();

  if (event === 'cancel' || (event === 'complete' && state.task?.status === TASK_STATUS.OWNED)) {
    return { ...state, task: null };
  }

  if (!state.task) {
    if (event !== 'require-defense') throw invalidTransition('idle', event);
    if (!CONSEQUENCES.has(input.consequence)) {
      throw new TypeError('consequence must be medium or high');
    }

    return {
      ...state,
      task: {
        id: input.taskId ?? randomUUID(),
        createdAt: now,
        consequence: input.consequence,
        status: TASK_STATUS.DEFENSE_REQUIRED,
        defense: { status: 'required', completedAt: null },
        review: { status: 'not-started', fingerprint: null, completedAt: null },
        bypass: null,
      },
    };
  }

  const task = structuredClone(state.task);

  if (task.status === TASK_STATUS.DEFENSE_REQUIRED && ['pass-defense', 'bypass-defense'].includes(event)) {
    const bypassed = event === 'bypass-defense';
    task.status = TASK_STATUS.IMPLEMENTATION_OPEN;
    task.defense = { status: bypassed ? 'bypassed' : 'passed', completedAt: now };
    task.bypass = bypassed ? { checkpoint: 'defense', recordedAt: now } : null;
    return { ...state, task };
  }

  if (task.status === TASK_STATUS.IMPLEMENTATION_OPEN && event === 'mutate') {
    task.status = TASK_STATUS.REVIEW_REQUIRED;
    task.review = { status: 'required', fingerprint: input.fingerprint ?? null, completedAt: null };
    return { ...state, task };
  }

  if (task.status === TASK_STATUS.REVIEW_REQUIRED && ['pass-review', 'bypass-review'].includes(event)) {
    if (!input.fingerprint) throw new TypeError('fingerprint is required to complete review');
    const bypassed = event === 'bypass-review';
    task.status = TASK_STATUS.OWNED;
    task.review = { status: bypassed ? 'bypassed' : 'passed', fingerprint: input.fingerprint, completedAt: now };
    task.bypass = bypassed ? { checkpoint: 'review', recordedAt: now } : task.bypass;
    return { ...state, task };
  }

  if (task.status === TASK_STATUS.OWNED && event === 'mutate') {
    if (!input.fingerprint) throw new TypeError('fingerprint is required after an owned diff changes');
    if (input.fingerprint === task.review.fingerprint) return state;
    task.status = TASK_STATUS.REVIEW_REQUIRED;
    task.review = { status: 'stale', fingerprint: input.fingerprint, completedAt: null };
    return { ...state, task };
  }

  throw invalidTransition(task.status, event);
}

export async function readState(filePath) {
  const text = await readFile(filePath, 'utf8');
  const state = JSON.parse(text);
  assertState(state);
  return state;
}

export async function writeStateAtomic(filePath, state) {
  assertState(state);
  const target = resolve(filePath);
  const directory = dirname(target);
  const temporary = `${target}.tmp-${process.pid}-${randomUUID()}`;
  await mkdir(directory, { recursive: true });

  let handle;
  try {
    handle = await open(temporary, 'wx', 0o600);
    await handle.writeFile(`${JSON.stringify(state, null, 2)}\n`, 'utf8');
    await handle.sync();
    await handle.close();
    handle = undefined;
    await rename(temporary, target);
  } catch (error) {
    await handle?.close();
    await rm(temporary, { force: true });
    throw error;
  }
}

function assertState(state) {
  if (!state || state.schemaVersion !== 1 || typeof state.repositoryRoot !== 'string') {
    throw new TypeError('invalid OhMyDiff state');
  }
}

function invalidTransition(status, event) {
  return new Error(`cannot apply ${event} while task is ${status}`);
}
