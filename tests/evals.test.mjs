import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const scenariosRoot = new URL('../evals/scenarios/', import.meta.url);
const consequences = new Set(['low', 'medium', 'high']);
const checkpoints = new Set(['not-required', 'defense', 'review', 'phase-choice']);
const results = new Set(['not-required', 'owned', 'needs-clarification', 'bypassed']);

test('evaluation scenarios define complete, unique routing contracts', async () => {
  const scenarios = await loadScenarios();
  const ids = new Set();
  const coveredCheckpoints = new Set();

  for (const scenario of scenarios) {
    assert.equal(typeof scenario.id, 'string');
    assert.equal(ids.has(scenario.id), false, `duplicate scenario id: ${scenario.id}`);
    ids.add(scenario.id);
    assert.ok(consequences.has(scenario.consequence), `${scenario.id}: invalid consequence`);
    assert.equal(typeof scenario.task, 'string');
    assert.ok(checkpoints.has(scenario.expected?.checkpoint), `${scenario.id}: invalid checkpoint`);
    assert.ok(Number.isInteger(scenario.expected.maximumQuestions));
    assert.equal(typeof scenario.expected.requiresFreeTextEvidence, 'boolean');
    assert.ok(scenario.expected.finalResults?.every((result) => results.has(result)));
    coveredCheckpoints.add(scenario.expected.checkpoint);

    if (scenario.consequence !== 'low') {
      assert.ok(scenario.materialConcepts?.length, `${scenario.id}: material concepts required`);
      assert.equal(typeof scenario.plantedRisk, 'string');
    }
  }

  assert.deepEqual(coveredCheckpoints, checkpoints);
  const ambiguous = scenarios.find((scenario) => scenario.expected.checkpoint === 'phase-choice');
  assert.equal(ambiguous.expected.maximumPhaseChoiceQuestions, 1);
  assert.equal(ambiguous.expected.maximumSetupQuestions, 0);
});

async function loadScenarios() {
  const scenarios = [];
  for (const consequence of await readdir(scenariosRoot, { withFileTypes: true })) {
    if (!consequence.isDirectory()) continue;
    const directory = new URL(`${consequence.name}/`, scenariosRoot);
    for (const file of await readdir(directory)) {
      if (file.endsWith('.json')) scenarios.push(JSON.parse(await readFile(new URL(file, directory), 'utf8')));
    }
  }
  return scenarios;
}
