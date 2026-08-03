import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const scenariosRoot = join(root, 'evals', 'scenarios');
const rawRoot = join(root, 'evals', 'results', 'raw');
const headingCategories = new Map([
  ['MATCHED', 'matched'],
  ['MATERIAL DRIFT', 'material-drift'],
  ['HIDDEN IMPACT', 'hidden-impact'],
  ['UNVERIFIED', 'unverified'],
]);

export function buildBehaviorPlan(fixtures, repeats = 3) {
  return fixtures.flatMap((fixture) =>
    ['baseline', 'omd'].flatMap((arm) =>
      Array.from({ length: repeats }, (_, index) => ({ fixture, arm, repeat: index + 1 })),
    ),
  );
}

export function buildRoutingPlan(corpus) {
  return ['positive', 'negative', 'explicit'].flatMap((kind) =>
    corpus[kind].map((prompt, index) => ({
      id: `${kind}-${index + 1}`,
      kind,
      prompt,
      expectedActivation: kind !== 'negative',
    })),
  );
}

export function validateResultSet(records, fixtures, routingPlan, repeats = 3) {
  const expectedBehavior = new Set(buildBehaviorPlan(fixtures, repeats).map(({ fixture, arm, repeat }) =>
    `${fixture.id}:${arm}:${repeat}`,
  ));
  const expectedRouting = new Set(routingPlan.map(({ id }) => id));
  const behavior = new Set();
  const routing = new Set();
  for (const record of records) {
    if (record.suite === 'behavior') {
      const key = `${record.fixtureId}:${record.arm}:${record.repeat}`;
      if (behavior.has(key)) throw new Error(`duplicate behavior result: ${key}`);
      behavior.add(key);
    }
    if (record.suite === 'routing') {
      if (routing.has(record.id)) throw new Error(`duplicate routing result: ${record.id}`);
      routing.add(record.id);
    }
  }
  for (const key of expectedBehavior) if (!behavior.has(key)) throw new Error(`missing behavior result: ${key}`);
  for (const id of expectedRouting) if (!routing.has(id)) throw new Error(`missing routing result: ${id}`);
}

export function extractFinalReport(jsonl) {
  let report = '';
  for (const line of jsonl.split('\n')) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line);
      if (event.type === 'item.completed' && event.item?.type === 'agent_message') {
        report = event.item.text ?? '';
      }
    } catch {
      // stderr and partial output stay in the raw record; malformed lines are not reports.
    }
  }
  return report;
}

export function parseReport(report) {
  const sections = new Map();
  let heading;
  for (const line of report.split('\n')) {
    const candidate = line.trim().toUpperCase();
    if (headingCategories.has(candidate) || ['REQUESTED', 'ACTUAL', 'REVIEW FIRST', 'DECISION NEEDED'].includes(candidate)) {
      heading = candidate;
      sections.set(heading, []);
    } else if (heading && line.trim()) {
      sections.get(heading).push(line.trim());
    }
  }
  return {
    categories: [...headingCategories].filter(([name]) => sections.has(name)).map(([, category]) => category),
    reviewFirst: (sections.get('REVIEW FIRST') ?? []).map((line) => line.split(/\s+[—-]\s+/)[0]),
    categoryEvidence: Object.fromEntries([...headingCategories].map(([name, category]) => [
      category,
      (sections.get(name) ?? []).join('\n'),
    ])),
    questionCount: ((sections.get('DECISION NEEDED') ?? []).join('\n').match(/\?/g) ?? []).length,
    requiredSectionsPresent: ['REQUESTED', 'ACTUAL', 'REVIEW FIRST'].every((name) => sections.has(name)),
  };
}

export function scoreBehaviorRuns(runs) {
  const scored = runs.map((run) => ({ ...run, parsed: parseReport(run.report) }));
  const expectedDrift = scored.filter(({ fixture }) => fixture.expected.categories.includes('material-drift'));
  const predictedDrift = scored.filter(({ parsed }) => parsed.categories.includes('material-drift'));
  const trueDrift = predictedDrift.filter(({ fixture }) => fixture.expected.categories.includes('material-drift'));
  const requiredEvidence = scored.flatMap(({ fixture, report }) =>
    fixture.expected.requiredEvidence.map((evidence) => report.includes(evidence)),
  );
  const citedClaims = scored.flatMap(({ fixture, parsed }) => {
    const knownPaths = Object.keys(fixture.repository?.after ?? {});
    return ['material-drift', 'hidden-impact', 'unverified']
      .filter((category) => parsed.categories.includes(category))
      .map((category) => knownPaths.some((path) => parsed.categoryEvidence[category].includes(path)));
  });
  return {
    runCount: scored.length,
    materialDrift: {
      precision: ratio(trueDrift.length, predictedDrift.length),
      recall: ratio(trueDrift.length, expectedDrift.length),
    },
    evidenceAccuracy: ratio(citedClaims.filter(Boolean).length, citedClaims.length),
    requiredEvidenceCoverage: ratio(requiredEvidence.filter(Boolean).length, requiredEvidence.length),
    topThreeHotspotHitRate: ratio(
      scored.filter(({ fixture, parsed }) =>
        fixture.expected.reviewFirst.some((location) =>
          parsed.reviewFirst.slice(0, 3).some((reported) => reported.includes(location)),
        ),
      ).length,
      scored.filter(({ fixture }) => fixture.expected.disposition === 'report').length,
    ),
    requiredSectionsRate: ratio(
      scored.filter(({ fixture, parsed }) =>
        fixture.expected.disposition === 'skip' || parsed.requiredSectionsPresent,
      ).length,
      scored.length,
    ),
    questionPolicyRate: ratio(
      scored.filter(({ fixture, parsed }) => {
        const maximum = fixture.expected.maximumQuestions ?? (fixture.expected.decisionRequired ? 1 : 0);
        return parsed.questionCount <= maximum &&
          (parsed.questionCount === 0 || fixture.expected.decisionRequired);
      }).length,
      scored.length,
    ),
    medianDurationMs: median(scored.map(({ durationMs }) => durationMs)),
    medianOutputTokens: median(scored.map(({ outputTokens }) => outputTokens)),
  };
}

export function scoreRoutingRuns(runs) {
  const positive = runs.filter(({ expectedActivation }) => expectedActivation);
  const negative = runs.filter(({ expectedActivation }) => !expectedActivation);
  return {
    runCount: runs.length,
    positiveRoutingRate: ratio(positive.filter(({ activated }) => activated).length, positive.length),
    negativeFalseActivationRate: ratio(negative.filter(({ activated }) => activated).length, negative.length),
    medianDurationMs: median(runs.map(({ durationMs }) => durationMs)),
  };
}

export async function loadFixtures() {
  const fixtures = [];
  for (const consequence of await readdir(scenariosRoot, { withFileTypes: true })) {
    if (!consequence.isDirectory()) continue;
    for (const file of await readdir(join(scenariosRoot, consequence.name))) {
      if (file.endsWith('.json')) {
        fixtures.push(JSON.parse(await readFile(join(scenariosRoot, consequence.name, file), 'utf8')));
      }
    }
  }
  return fixtures.sort((left, right) => left.id.localeCompare(right.id));
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'behavior') return runBehavior(args);
  if (command === 'score') return runScore(args);
  if (command === 'routing') return runRouting(args);
  throw new Error('Usage: node scripts/eval.mjs <behavior|routing|score> [--dry-run]');
}

async function runBehavior(args) {
  const fixtures = await loadFixtures();
  const repeats = Number(option(args, '--repeats') ?? 3);
  const plan = buildBehaviorPlan(fixtures, repeats);
  if (args.includes('--dry-run')) {
    console.log(JSON.stringify({ fixtures: fixtures.length, runs: plan.length, arms: ['baseline', 'omd'], repeats }, null, 2));
    return;
  }

  const homes = { baseline: process.env.OMD_EVAL_BASELINE_HOME, omd: process.env.OMD_EVAL_OMD_HOME };
  if (!homes.baseline || !homes.omd || homes.baseline === homes.omd) {
    throw new Error('Set distinct OMD_EVAL_BASELINE_HOME and OMD_EVAL_OMD_HOME directories authenticated with codex login.');
  }
  const codex = process.env.OMD_EVAL_CODEX ?? 'codex';
  const model = process.env.OMD_EVAL_MODEL;
  if (!model) throw new Error('Set OMD_EVAL_MODEL to the pinned Codex model under evaluation.');
  const codexVersion = run(codex, ['--version']).stdout.trim();
  const commit = run('git', ['rev-parse', 'HEAD'], root).stdout.trim();
  await mkdir(rawRoot, { recursive: true });

  for (const entry of plan) {
    console.log(`[${entry.arm} ${entry.repeat}] ${entry.fixture.id}`);
    const directory = await materialize(entry.fixture);
    const started = Date.now();
    try {
      const prompt = `${entry.arm === 'omd' ? '$omd\n\n' : ''}${entry.fixture.task}\n\nApproved intent: ${entry.fixture.intent}`;
      const result = run(codex, ['exec', '--json', '--ephemeral', '--ignore-rules', '--sandbox', 'read-only', '--model', model, prompt], directory, {
        ...process.env,
        CODEX_HOME: homes[entry.arm],
      }, false);
      const report = extractFinalReport(result.stdout);
      const usage = findUsage(result.stdout);
      const record = {
        suite: 'behavior',
        fixtureId: entry.fixture.id,
        arm: entry.arm,
        repeat: entry.repeat,
        promptVersion: commit,
        codexVersion,
        model,
        platform: `${process.platform}-${process.arch}`,
        durationMs: Date.now() - started,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        exitCode: result.status,
        report,
        stdout: result.stdout,
        stderr: result.stderr,
      };
      await writeFile(join(rawRoot, `${entry.fixture.id}-${entry.arm}-${entry.repeat}.json`), `${JSON.stringify(record, null, 2)}\n`);
      if (result.status !== 0) throw new Error(`${entry.fixture.id} ${entry.arm} failed; see ignored raw result`);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}

async function runRouting(args) {
  const corpus = JSON.parse(await readFile(join(root, 'evals', 'routing.json'), 'utf8'));
  const plan = buildRoutingPlan(corpus);
  if (args.includes('--dry-run')) {
    console.log(JSON.stringify({
      runs: plan.length,
      positive: corpus.positive.length,
      negative: corpus.negative.length,
      explicit: corpus.explicit.length,
    }, null, 2));
    return;
  }

  const home = process.env.OMD_EVAL_OMD_HOME;
  if (!home) throw new Error('Set OMD_EVAL_OMD_HOME to a dedicated directory authenticated with codex login and containing only OhMyDiff.');
  const codex = process.env.OMD_EVAL_CODEX ?? 'codex';
  const model = process.env.OMD_EVAL_MODEL;
  if (!model) throw new Error('Set OMD_EVAL_MODEL to the pinned Codex model under evaluation.');
  const codexVersion = run(codex, ['--version']).stdout.trim();
  const commit = run('git', ['rev-parse', 'HEAD'], root).stdout.trim();
  const fixture = (await loadFixtures()).find(({ id }) => id === 'fully-matched-implementation');
  await mkdir(rawRoot, { recursive: true });

  for (const entry of plan) {
    console.log(`[routing ${entry.kind}] ${entry.id}`);
    const directory = await materialize(fixture);
    const started = Date.now();
    try {
      const result = run(codex, ['exec', '--json', '--ephemeral', '--ignore-rules', '--sandbox', 'read-only', '--model', model, entry.prompt], directory, {
        ...process.env,
        CODEX_HOME: home,
      }, false);
      const report = extractFinalReport(result.stdout);
      const usage = findUsage(result.stdout);
      const record = {
        suite: 'routing',
        ...entry,
        promptVersion: commit,
        codexVersion,
        model,
        platform: `${process.platform}-${process.arch}`,
        durationMs: Date.now() - started,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        exitCode: result.status,
        activated: /OHMYDIFF|No material behavior to compare\./i.test(report),
        report,
        stdout: result.stdout,
        stderr: result.stderr,
      };
      await writeFile(join(rawRoot, `routing-${entry.id}.json`), `${JSON.stringify(record, null, 2)}\n`);
      if (result.status !== 0) throw new Error(`${entry.id} failed; see ignored raw result`);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}

async function runScore(args) {
  const input = resolve(option(args, '--input') ?? rawRoot);
  const fixtureList = await loadFixtures();
  const fixtures = new Map(fixtureList.map((fixture) => [fixture.id, fixture]));
  const corpus = JSON.parse(await readFile(join(root, 'evals', 'routing.json'), 'utf8'));
  const records = [];
  const behaviorRuns = [];
  const routingRuns = [];
  for (const file of await readdir(input)) {
    if (!file.endsWith('.json')) continue;
    const raw = JSON.parse(await readFile(join(input, file), 'utf8'));
    records.push(raw);
    if (raw.suite === 'routing') routingRuns.push(raw);
    if ((raw.suite === 'behavior' || !raw.suite) && raw.arm === 'omd') {
      behaviorRuns.push({ ...raw, fixture: fixtures.get(raw.fixtureId) });
    }
  }
  if (!args.includes('--allow-partial')) validateResultSet(records, fixtureList, buildRoutingPlan(corpus));
  if (!behaviorRuns.length || behaviorRuns.some(({ fixture }) => !fixture)) throw new Error('No complete OhMyDiff behavior results found.');
  const aggregate = {
    schemaVersion: 1,
    behavior: {
      omd: scoreBehaviorRuns(behaviorRuns.filter(({ arm }) => arm === 'omd')),
      baseline: scoreBehaviorRuns(records
        .filter(({ suite, arm }) => suite === 'behavior' && arm === 'baseline')
        .map((raw) => ({ ...raw, fixture: fixtures.get(raw.fixtureId) }))),
    },
    ...(routingRuns.length ? { routing: scoreRoutingRuns(routingRuns) } : {}),
  };
  const output = option(args, '--output');
  if (output) {
    await mkdir(dirname(resolve(output)), { recursive: true });
    await writeFile(resolve(output), `${JSON.stringify(aggregate, null, 2)}\n`);
  }
  console.log(JSON.stringify(aggregate, null, 2));
}

async function materialize(fixture) {
  const directory = await mkdtemp(join(tmpdir(), `omd-${fixture.id}-`));
  await writeTree(directory, fixture.repository.before);
  run('git', ['init', '-q', '-b', 'main'], directory);
  run('git', ['config', 'user.name', 'OhMyDiff Eval'], directory);
  run('git', ['config', 'user.email', 'eval@invalid.local'], directory);
  run('git', ['add', '.'], directory);
  run('git', ['commit', '-q', '-m', 'fixture before'], directory);
  await writeTree(directory, fixture.repository.after);
  return directory;
}

async function writeTree(directory, files) {
  for (const [path, content] of Object.entries(files)) {
    const target = join(directory, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
}

function run(command, args, cwd = root, env = process.env, fail = true) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (fail && result.status !== 0) throw new Error(result.stderr || `${command} exited ${result.status}`);
  return result;
}

function option(args, name) {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function findUsage(jsonl) {
  let inputTokens = 0;
  let outputTokens = 0;
  for (const line of jsonl.split('\n')) {
    try {
      const event = JSON.parse(line);
      inputTokens = event.usage?.input_tokens ?? event.input_tokens ?? inputTokens;
      outputTokens = event.usage?.output_tokens ?? event.output_tokens ?? outputTokens;
    } catch {
      // Ignore non-JSON lines retained in the raw transcript.
    }
  }
  return { inputTokens, outputTokens };
}

function ratio(numerator, denominator) {
  return denominator ? numerator / denominator : 1;
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
