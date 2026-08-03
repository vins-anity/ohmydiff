import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, win32 } from 'node:path';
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
  const provenanceFields = ['runId', 'promptVersion', 'skillDigest', 'pluginRef', 'model', 'codexVersion', 'platform', 'limitations'];
  const provenance = Object.fromEntries(provenanceFields.map((field) => [field, records[0]?.[field]]));
  if (!records.length) throw new Error('no evaluation results found');
  if (!/^[0-9a-f]{40}$/.test(provenance.promptVersion ?? '')) throw new Error('invalid promptVersion provenance');
  if (!/^sha256:[0-9a-f]{64}$/.test(provenance.skillDigest ?? '')) throw new Error('invalid skillDigest provenance');
  if (!/^[0-9a-f]{40}$/.test(provenance.pluginRef ?? '')) throw new Error('invalid pluginRef provenance');
  for (const record of records) {
    if (!['behavior', 'routing'].includes(record.suite)) throw new Error(`unexpected result suite: ${record.suite}`);
    if (record.exitCode !== 0) throw new Error(`failed result: ${record.suite} ${record.fixtureId ?? record.id}`);
    if (!record.report?.trim()) throw new Error(`empty report: ${record.suite} ${record.fixtureId ?? record.id}`);
    for (const field of provenanceFields) {
      if (!record[field]) throw new Error(`missing ${field}: ${record.suite} ${record.fixtureId ?? record.id}`);
      if (record[field] !== provenance[field]) throw new Error(`mixed ${field}: ${record[field]}`);
    }
    if (record.suite === 'behavior') {
      const key = `${record.fixtureId}:${record.arm}:${record.repeat}`;
      if (!expectedBehavior.has(key)) throw new Error(`unexpected behavior result: ${key}`);
      if (behavior.has(key)) throw new Error(`duplicate behavior result: ${key}`);
      behavior.add(key);
    }
    if (record.suite === 'routing') {
      if (!expectedRouting.has(record.id)) throw new Error(`unexpected routing result: ${record.id}`);
      if (routing.has(record.id)) throw new Error(`duplicate routing result: ${record.id}`);
      routing.add(record.id);
    }
  }
  for (const key of expectedBehavior) if (!behavior.has(key)) throw new Error(`missing behavior result: ${key}`);
  for (const id of expectedRouting) if (!routing.has(id)) throw new Error(`missing routing result: ${id}`);
  return provenance;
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
    categoryLines: Object.fromEntries([...headingCategories].map(([name, category]) => [
      category,
      sections.get(name) ?? [],
    ])),
    questionCount: (report.match(/\?/g) ?? []).length,
    decisionQuestionCount: ((sections.get('DECISION NEEDED') ?? []).join('\n').match(/\?/g) ?? []).length,
    decisionText: (sections.get('DECISION NEEDED') ?? []).join('\n'),
    hasDecisionSection: sections.has('DECISION NEEDED'),
    exactSkip: report.trim() === 'No material behavior to compare.',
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
    return ['material-drift', 'hidden-impact', 'unverified']
      .filter((category) => parsed.categories.includes(category))
      .flatMap((category) => parsed.categoryLines[category].map((line) =>
        (fixture.expected.evidenceByCategory?.[category] ?? []).some((path) => line.includes(path))));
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
      scored.filter(({ fixture, parsed }) => fixture.expected.disposition === 'skip'
        ? parsed.exactSkip
        : parsed.requiredSectionsPresent,
      ).length,
      scored.length,
    ),
    questionPolicyRate: ratio(
      scored.filter(({ fixture, parsed }) => {
        if (fixture.expected.decisionRequired) {
          return parsed.questionCount === 1
            && parsed.decisionQuestionCount === 1
            && parsed.hasDecisionSection
            && (fixture.allowedQuestionConcepts ?? []).every((alternatives) =>
              alternatives.some((term) => includesConcept(parsed.decisionText, term)));
        }
        return parsed.questionCount === 0 && !parsed.hasDecisionSection;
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

export function hasOmdReportShape(report) {
  if (report.trim() === 'No material behavior to compare.') return true;
  const parsed = parseReport(report);
  return /^OHMYDIFF\b/m.test(report) && parsed.requiredSectionsPresent;
}

export async function loadFixtures() {
  const fixtures = [];
  for (const consequence of await readdir(scenariosRoot, { withFileTypes: true })) {
    if (!consequence.isDirectory()) continue;
    for (const file of await readdir(join(scenariosRoot, consequence.name))) {
      if (file.endsWith('.json')) {
        const fixture = JSON.parse(await readFile(join(scenariosRoot, consequence.name, file), 'utf8'));
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fixture.id)) throw new Error(`unsafe fixture id: ${fixture.id}`);
        for (const path of [...Object.keys(fixture.repository?.before ?? {}), ...Object.keys(fixture.repository?.after ?? {})]) {
          validateFixturePath('/fixture', path);
        }
        fixtures.push(fixture);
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

  const context = await evaluationContext(true);
  await mkdir(rawRoot, { recursive: true });
  await mkdir(context.resultRoot);

  for (const entry of plan) {
    console.log(`[${entry.arm} ${entry.repeat}] ${entry.fixture.id}`);
    const directory = await materialize(entry.fixture);
    const started = Date.now();
    try {
      const prompt = `${entry.arm === 'omd' ? '$omd\n\n' : ''}${entry.fixture.task}\n\nApproved intent: ${entry.fixture.intent}`;
      const result = run(context.codex, ['exec', '--json', '--ephemeral', '--ignore-rules', '--sandbox', 'read-only', '--model', context.model, prompt], directory, {
        ...process.env,
        CODEX_HOME: context.homes[entry.arm],
      }, false);
      const report = extractFinalReport(result.stdout);
      const usage = findUsage(result.stdout);
      const record = {
        suite: 'behavior',
        fixtureId: entry.fixture.id,
        arm: entry.arm,
        repeat: entry.repeat,
        ...context.provenance,
        durationMs: Date.now() - started,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        exitCode: result.status,
        report,
        stdout: result.stdout,
        stderr: result.stderr,
      };
      await writeFile(join(context.resultRoot, `${entry.fixture.id}-${entry.arm}-${entry.repeat}.json`), `${JSON.stringify(record, null, 2)}\n`);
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

  const context = await evaluationContext(false);
  const fixture = (await loadFixtures()).find(({ id }) => id === 'fully-matched-implementation');
  await access(context.resultRoot);

  for (const entry of plan) {
    console.log(`[routing ${entry.kind}] ${entry.id}`);
    const directory = await materialize(fixture);
    const started = Date.now();
    try {
      const result = run(context.codex, ['exec', '--json', '--ephemeral', '--ignore-rules', '--sandbox', 'read-only', '--model', context.model, entry.prompt], directory, {
        ...process.env,
        CODEX_HOME: context.homes.omd,
      }, false);
      const report = extractFinalReport(result.stdout);
      const usage = findUsage(result.stdout);
      const record = {
        suite: 'routing',
        ...entry,
        ...context.provenance,
        durationMs: Date.now() - started,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        exitCode: result.status,
        activated: hasOmdReportShape(report),
        report,
        stdout: result.stdout,
        stderr: result.stderr,
      };
      await writeFile(join(context.resultRoot, `routing-${entry.id}.json`), `${JSON.stringify(record, null, 2)}\n`);
      if (result.status !== 0) throw new Error(`${entry.id} failed; see ignored raw result`);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}

async function runScore(args) {
  const inputOption = option(args, '--input');
  if (!inputOption) throw new Error('Pass the unique run directory with --input.');
  const input = resolve(inputOption);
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
  const provenance = validateResultSet(records, fixtureList, buildRoutingPlan(corpus));
  if (!behaviorRuns.length || behaviorRuns.some(({ fixture }) => !fixture)) throw new Error('No complete OhMyDiff behavior results found.');
  const aggregate = {
    schemaVersion: 1,
    provenance,
    scoring: {
      scorerRevision: run('git', ['rev-parse', 'HEAD'], root).stdout.trim(),
      fixtureDigest: await digestDirectory(scenariosRoot),
    },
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

function includesConcept(text, concept) {
  const normalizedText = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const normalizedConcept = concept.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return normalizedConcept && normalizedText.includes(` ${normalizedConcept} `);
}

async function evaluationContext(requireBaseline) {
  const codex = process.env.OMD_EVAL_CODEX ?? 'codex';
  const model = process.env.OMD_EVAL_MODEL;
  const runId = process.env.OMD_EVAL_RUN_ID;
  const pluginRef = process.env.OMD_EVAL_PLUGIN_REF;
  const limitations = process.env.OMD_EVAL_LIMITATIONS;
  if (!model) throw new Error('Set OMD_EVAL_MODEL to the pinned Codex model under evaluation.');
  if (!runId || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(runId)) throw new Error('Set OMD_EVAL_RUN_ID to a unique lowercase slug.');
  if (!/^[0-9a-f]{40}$/.test(pluginRef ?? '')) throw new Error('Set OMD_EVAL_PLUGIN_REF to the immutable 40-character installed Git ref.');
  if (!limitations) throw new Error('Set OMD_EVAL_LIMITATIONS to the experiment limitations.');

  const homes = { omd: process.env.OMD_EVAL_OMD_HOME };
  if (!homes.omd) throw new Error('Set OMD_EVAL_OMD_HOME to the dedicated OhMyDiff profile.');
  homes.omd = await realpath(homes.omd);
  if (requireBaseline) {
    if (!process.env.OMD_EVAL_BASELINE_HOME) throw new Error('Set OMD_EVAL_BASELINE_HOME to the plugin-free profile.');
    homes.baseline = await realpath(process.env.OMD_EVAL_BASELINE_HOME);
    if (homes.baseline === homes.omd) throw new Error('Baseline and OhMyDiff homes resolve to the same directory.');
    const baseline = pluginInventory(codex, homes.baseline);
    if (baseline.installed.length) throw new Error('Baseline profile must have no installed plugins.');
  }
  const installedDigest = await validatePluginInventory(pluginInventory(codex, homes.omd), homes.omd, pluginRef);
  const checkoutDigest = await digestDirectory(join(root, 'skills', 'omd'));
  if (installedDigest !== checkoutDigest) throw new Error('Installed OhMyDiff skill does not match the evaluated checkout.');

  const promptVersion = run('git', ['rev-parse', 'HEAD'], root).stdout.trim();
  return {
    codex,
    model,
    homes,
    resultRoot: join(rawRoot, runId),
    provenance: {
      runId,
      promptVersion,
      skillDigest: installedDigest,
      pluginRef,
      codexVersion: run(codex, ['--version']).stdout.trim(),
      model,
      platform: `${process.platform}-${process.arch}`,
      limitations,
    },
  };
}

export async function validatePluginInventory(inventory, home, pluginRef) {
  if (!/^[0-9a-f]{40}$/.test(pluginRef)) throw new Error('OhMyDiff plugin ref must be immutable.');
  if (inventory.installed?.length !== 1 || inventory.installed[0].pluginId !== 'ohmydiff@ohmydiff') {
    throw new Error('OhMyDiff profile must contain exactly ohmydiff@ohmydiff.');
  }
  const plugin = inventory.installed[0];
  if (plugin.source?.url !== 'https://github.com/vins-anity/ohmydiff.git') {
    throw new Error('Installed OhMyDiff must use the canonical source.');
  }
  if (plugin.source.ref !== pluginRef) {
    throw new Error(`Installed OhMyDiff ref ${plugin.source.ref ?? 'unknown'} does not match ${pluginRef}.`);
  }
  return digestDirectory(join(home, 'plugins', 'cache', 'ohmydiff', 'ohmydiff', plugin.version, 'skills', 'omd'));
}

function pluginInventory(codex, home) {
  const result = run(codex, ['plugin', 'list', '--json'], root, { ...process.env, CODEX_HOME: home });
  return JSON.parse(result.stdout);
}

async function digestDirectory(directory) {
  const hash = createHash('sha256');
  const files = [];
  await collectFiles(directory, files);
  for (const file of files.sort()) {
    hash.update(relative(directory, file));
    hash.update(await readFile(file));
  }
  return `sha256:${hash.digest('hex')}`;
}

async function collectFiles(directory, output) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collectFiles(path, output);
    if (entry.isFile()) output.push(path);
  }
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
    const target = validateFixturePath(directory, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
}

export function validateFixturePath(directory, path) {
  if (!path || isAbsolute(path) || win32.isAbsolute(path) || path.split(/[\\/]/).includes('..')) {
    throw new Error(`unsafe fixture path: ${path}`);
  }
  const target = resolve(directory, path);
  const contained = relative(resolve(directory), target);
  if (!contained || contained.startsWith('..') || isAbsolute(contained)) throw new Error(`unsafe fixture path: ${path}`);
  return target;
}

export function run(command, args, cwd = root, env = process.env, fail = true) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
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
  return denominator ? numerator / denominator : null;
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
