# Evaluation Methodology

OhMyDiff publishes its fixtures, runner, scorer, and sanitized aggregates. Raw Codex JSONL, credentials, private compatibility notes, and local paths are never committed.

## Corpus

`evals/scenarios/` contains eight self-contained before/after repositories. They cover a full match, policy drift, shared-caller impact, missing evidence, conflicting intent, formatting-only work, a security regression with an inert prompt-injection string, and a 21-file scope drift. `evals/routing.json` adds ten positive requests, ten negative controls, and one explicit `$omd` smoke.

## Isolated profiles

Create two directories outside this repository and authenticate each independently. Do not copy credentials between them.

```sh
CODEX_HOME=/absolute/path/to/baseline-home codex login
CODEX_HOME=/absolute/path/to/omd-home codex login
CODEX_HOME=/absolute/path/to/omd-home codex plugin marketplace add vins-anity/ohmydiff
CODEX_HOME=/absolute/path/to/omd-home codex plugin add ohmydiff@ohmydiff
```

The baseline home must contain no plugins. The OhMyDiff home must contain only OhMyDiff.

## Reproduction

Pin the model and immutable plugin ref explicitly. Give each experiment a new lowercase run ID; the behavior command refuses to reuse its result directory. The runner verifies the baseline has no installed plugins, the OhMyDiff home contains only `ohmydiff@ohmydiff` at the expected ref, and both homes resolve to different paths. It records the Codex version, model, OS, commit, canonical-skill digest, latency, token usage, exit status, and declared limitations.

```sh
OMD_EVAL_BASELINE_HOME=/absolute/path/to/baseline-home \
OMD_EVAL_OMD_HOME=/absolute/path/to/omd-home \
OMD_EVAL_CODEX=/absolute/path/to/pinned/codex \
OMD_EVAL_RUN_ID=alpha-1 \
OMD_EVAL_PLUGIN_REF=<immutable-git-ref> \
OMD_EVAL_LIMITATIONS="single model and operating-system family" \
OMD_EVAL_MODEL=<model> npm run eval:behavior

OMD_EVAL_OMD_HOME=/absolute/path/to/omd-home \
OMD_EVAL_CODEX=/absolute/path/to/pinned/codex \
OMD_EVAL_RUN_ID=alpha-1 \
OMD_EVAL_PLUGIN_REF=<immutable-git-ref> \
OMD_EVAL_LIMITATIONS="single model and operating-system family" \
OMD_EVAL_MODEL=<model> npm run eval:routing

npm run eval:score -- \
  --input evals/results/raw/alpha-1 \
  --output evals/results/alpha-aggregate.json
```

Each behavior arm runs every fixture three times: 48 runs total. Scoring rejects missing, duplicate, failed, empty, unexpected, or mixed-provenance records. Evidence accuracy requires an expected path in its annotated discrepancy category; undefined ratios remain `null`. Routing is measured through complete OMD-shaped output because the CLI does not expose skill-selection telemetry, and this proxy is stated as a limitation. Current linked references remain canonical unless a separately recorded consolidated-skill experiment reduces uncached input or tool usage by at least 10% without lowering any quality or routing metric.
