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

Pin the model explicitly; the runner records the Codex version, model, OS, commit, prompt version, latency, output tokens, exit status, and limitations retained in raw output.

```sh
OMD_EVAL_BASELINE_HOME=/absolute/path/to/baseline-home \
OMD_EVAL_OMD_HOME=/absolute/path/to/omd-home \
OMD_EVAL_MODEL=<model> npm run eval:behavior

OMD_EVAL_OMD_HOME=/absolute/path/to/omd-home \
OMD_EVAL_MODEL=<model> npm run eval:routing

npm run eval:score -- \
  --input evals/results/raw \
  --output evals/results/alpha-aggregate.json
```

Each behavior arm runs every fixture three times: 48 runs total. The scorer reports material-drift precision and recall, evidence accuracy, top-three hotspot hit rate, report completeness, question-policy compliance, latency, and output size. Current linked references remain canonical unless a separately recorded consolidated-skill experiment reduces uncached input or tool usage by at least 10% without lowering any quality or routing metric.
