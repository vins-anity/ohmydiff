import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const scenariosRoot = new URL('../evals/scenarios/', import.meta.url);
const consequences = new Set(['low', 'medium', 'high']);
const dispositions = new Set(['skip', 'report']);
const categories = new Set(['matched', 'material-drift', 'hidden-impact', 'unverified']);
const retiredFields = ['checkpoint', 'finalResults', 'requiresFreeTextEvidence'];

test('evaluation scenarios define complete, unique discrepancy-report contracts', async () => {
  const scenarios = await loadScenarios();
  assert.equal(scenarios.length, 8);
  const ids = new Set();
  const coveredCategories = new Set();

  for (const scenario of scenarios) {
    assert.equal(typeof scenario.id, 'string');
    assert.equal(ids.has(scenario.id), false, `duplicate scenario id: ${scenario.id}`);
    ids.add(scenario.id);
    assert.ok(consequences.has(scenario.consequence), `${scenario.id}: invalid consequence`);
    assert.equal(typeof scenario.task, 'string');
    assert.equal(typeof scenario.intent, 'string');
    assert.ok(Object.keys(scenario.repository?.before ?? {}).length, `${scenario.id}: before state required`);
    assert.ok(Object.keys(scenario.repository?.after ?? {}).length, `${scenario.id}: after state required`);
    assert.ok(scenario.allowedQuestions?.every((question) => typeof question === 'string'));

    const expected = scenario.expected;
    assert.ok(dispositions.has(expected?.disposition), `${scenario.id}: invalid disposition`);
    assert.ok(expected.categories?.every((category) => categories.has(category)));
    assert.equal(new Set(expected.categories).size, expected.categories.length);
    assert.equal(typeof expected.decisionRequired, 'boolean');
    assert.ok(Number.isInteger(expected.maximumQuestions));
    assert.equal(expected.maximumQuestions, expected.decisionRequired ? 1 : 0);
    assert.equal(scenario.allowedQuestions.length, expected.maximumQuestions);
    if (expected.decisionRequired) {
      assert.ok(scenario.allowedQuestionConcepts?.length, `${scenario.id}: question concepts required`);
      assert.ok(scenario.allowedQuestionConcepts.every((group) =>
        group.length && group.every((term) => typeof term === 'string')));
    }
    assert.ok(expected.requiredEvidence?.every((location) => typeof location === 'string'));
    assert.equal(typeof expected.evidenceByCategory, 'object');
    for (const [category, locations] of Object.entries(expected.evidenceByCategory)) {
      assert.ok(categories.has(category), `${scenario.id}: invalid evidence category`);
      assert.ok(expected.categories.includes(category), `${scenario.id}: evidence category not expected`);
      assert.ok(locations.length, `${scenario.id}: category evidence required`);
      assert.ok(locations.every((location) => expected.requiredEvidence.includes(location)));
    }
    assert.ok(expected.reviewFirst?.every((location) => typeof location === 'string'));
    for (const field of retiredFields) assert.equal(field in expected, false, `${scenario.id}: retired ${field}`);
    for (const category of expected.categories) coveredCategories.add(category);

    if (expected.disposition === 'skip') {
      assert.deepEqual(expected.categories, []);
      assert.deepEqual(expected.reviewFirst, []);
    } else {
      assert.ok(expected.reviewFirst.length, `${scenario.id}: review hotspots required`);
    }
  }

  assert.deepEqual(coveredCategories, categories);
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
