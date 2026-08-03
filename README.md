# OhMyDiff

> **AI wrote the diff. You own what ships.**

OhMyDiff compares what you asked for with what the agent actually changed.

Run `omd` after a meaningful AI-assisted change. It reconstructs the intent, traces the final behavior and its evidence, then shows matched behavior, material drift, hidden impact, unverified claims, and the code worth reviewing first.

```text
OHMYDIFF

REQUESTED
Cache successful profile lookups. Keep authorization failures uncached.

ACTUAL
Every profile response is cached for five minutes.

MATERIAL DRIFT
Authorization failures are cached for five minutes — src/profile/cache.ts:44

UNVERIFIED
No test covers a denied lookup followed by another request.

REVIEW FIRST
src/profile/cache.ts:44 — stores responses before checking status
tests/profile/cache.test.ts — missing denied-access coverage
```

OhMyDiff asks a question only when the evidence leaves a real product or engineering decision unresolved. It does not quiz developers, certify understanding, or replace planning, tests, debugging, or code review.

## Supported evaluation target

### Codex

Codex is the only v0.1 behavioral evaluation target. Install the public marketplace and plugin:

```sh
codex plugin marketplace add vins-anity/ohmydiff
codex plugin add ohmydiff@ohmydiff
```

Codex can select the skill when you ask it to compare a completed implementation with its request, issue, plan, or specification; `$omd` remains available for predictable manual invocation.

Update the marketplace snapshot, then reinstall the plugin:

```sh
codex plugin marketplace upgrade ohmydiff
codex plugin remove ohmydiff@ohmydiff
codex plugin add ohmydiff@ohmydiff
```

Uninstall OhMyDiff and remove its marketplace:

```sh
codex plugin remove ohmydiff@ohmydiff
codex plugin marketplace remove ohmydiff
```

The repository is pre-release. These commands are for alpha acceptance until a GitHub prerelease is published. A manifest and passing unit tests do not establish behavioral support; published claims require current Codex acceptance evidence.

## Packaging previews

Thin Cursor and Claude Code manifests are included for contributors and early experimentation. They package the same canonical `skills/omd/` behavior, contain no hooks or rewritten workflow, and have not passed OhMyDiff's behavioral acceptance suite.

- Cursor preview: `.cursor-plugin/plugin.json`
- Claude Code preview:

  ```sh
  claude plugin marketplace add vins-anity/ohmydiff
  claude plugin install ohmydiff@ohmydiff
  ```

  Invoke it explicitly as `/ohmydiff:omd`. Validate the package locally with `claude plugin validate . --strict`. This confirms packaging only, not Claude behavior.

## Development

Requirements: Node.js 22+ and npm.

```sh
npm ci
npm run check
```

See [architecture](docs/architecture.md), [evaluation methodology](evals/README.md), [preliminary results](evals/results/alpha-preliminary.json), [contributing](CONTRIBUTING.md), [security](SECURITY.md), and the [MIT license](LICENSE).
