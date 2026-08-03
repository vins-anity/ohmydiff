<p align="center">
  <img src="assets/brand/ohmydiff-brand-kit.png" width="820" alt="OhMyDiff identity system: requested intent and actual implementation aligned across a diff seam">
</p>

<h1 align="center">OhMyDiff</h1>

<p align="center"><em>AI wrote the diff. You own what ships.</em></p>

<p align="center">
  <a href="https://github.com/vins-anity/ohmydiff/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/vins-anity/ohmydiff/ci.yml?branch=main&style=flat-square&label=checks" alt="Checks"></a>
  <a href="https://github.com/vins-anity/ohmydiff/releases"><img src="https://img.shields.io/github/v/release/vins-anity/ohmydiff?include_prereleases&style=flat-square&label=release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT license"></a>
  <a href="https://ohmydiff.vercel.app"><img src="https://img.shields.io/badge/site-ohmydiff.vercel.app-C8FF5A?style=flat-square&labelColor=111111" alt="OhMyDiff website"></a>
</p>

OhMyDiff compares what you asked an AI coding agent to build with what it actually changed. Run `$omd` after a meaningful implementation to expose material drift, hidden impact, missing evidence, and the files worth reviewing first.

```text
OHMYDIFF

REQUESTED
Cache successful profile lookups. Keep authorization failures uncached.

ACTUAL
Every profile response is cached for five minutes.

MATERIAL DRIFT
Authorization failures are cached — src/profile/cache.ts:44

UNVERIFIED
No test covers a denied lookup followed by another request.

REVIEW FIRST
src/profile/cache.ts:44 — stores responses before checking status
tests/profile/cache.test.ts — missing denied-access coverage
```

It is read-only: no hooks, telemetry, persistent state, cloud service, or automatic enforcement. OhMyDiff asks at most one question, and only when the repository evidence leaves a real product or engineering decision unresolved.

## Install

Install separately in every host you use. **Codex is the behavior-tested v0.1 target.** The other adapters package the same canonical skill and are public previews until they pass host-specific behavioral evaluation.

| Host | Install |
|---|---|
| Codex app + CLI | `codex plugin marketplace add vins-anity/ohmydiff`<br>`codex plugin add ohmydiff@ohmydiff` |
| Claude Code | `claude plugin marketplace add vins-anity/ohmydiff`<br>`claude plugin install ohmydiff@ohmydiff` |
| Cursor | `npx skills add vins-anity/ohmydiff -a cursor` |
| Antigravity CLI | `agy plugin install https://github.com/vins-anity/ohmydiff` |
| Pi | `pi install git:github.com/vins-anity/ohmydiff` |
| GitHub Copilot CLI | `copilot plugin marketplace add vins-anity/ohmydiff`<br>`copilot plugin install ohmydiff@ohmydiff` |

Use `$omd` in Codex. Skill-capable preview hosts expose the same `omd` skill through their native skill or slash-command picker; Claude Code and Copilot namespace plugin commands as `/ohmydiff:omd`.

Cursor intentionally uses an on-demand Agent Skill, not an always-on `.cursor/rules` file. Drift analysis belongs after a completed change; loading it into every prompt would add noise and trigger at the wrong time. The included `.cursor-plugin/plugin.json` remains available for native marketplace testing.

## How it works

1. Reconstruct the request from the issue, plan, specification, and conversation.
2. Inspect the final comparison range, working tree, callers, contracts, tests, and side effects.
3. Separate matched behavior from material drift, hidden impact, and unverified claims.
4. Return evidence-linked findings and the smallest ranked `Review first` list.

The report contract is stable: `Requested`, `Actual`, optional discrepancy sections, `Review first`, and at most one `Decision needed`.

## Evidence, not promises

The reproducible alpha harness covers eight fixture repositories, 48 behavior runs, and 20 natural-language routing prompts. Preliminary Codex results reached 100% material-drift recall and 0% negative-prompt activation, but precision, evidence accuracy, routing, and output length remain below the stable-release gates. Read the [methodology](evals/README.md) and [alpha results](evals/results/0.1.0-alpha.1.md).

## Update and uninstall

| Host | Update | Uninstall |
|---|---|---|
| Codex | `codex plugin marketplace upgrade ohmydiff`, then reinstall | `codex plugin remove ohmydiff@ohmydiff` |
| Claude Code | `claude plugin marketplace update ohmydiff` | `claude plugin uninstall ohmydiff@ohmydiff` |
| Cursor | rerun the `npx skills add` command | remove the installed `omd` skill |
| Antigravity CLI | rerun the install command | `agy plugin uninstall ohmydiff` |
| Pi | `pi update git:github.com/vins-anity/ohmydiff` | `pi remove git:github.com/vins-anity/ohmydiff` |
| Copilot CLI | `copilot plugin update ohmydiff` | `copilot plugin uninstall ohmydiff` |

## Development

Requirements: Node.js 22+ and npm. Runtime behavior remains Markdown; Node is used only for validation and the evaluation harness.

```sh
npm ci
npm run check
```

See [architecture](docs/architecture.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md), and the [MIT license](LICENSE).
