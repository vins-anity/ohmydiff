<p align="center">
  <img src="assets/logo.png" width="100" alt="OhMyDiff logo">
</p>

<h1 align="center">OhMyDiff</h1>

<p align="center">
  <em>AI wrote the diff. You own what ships.</em>
</p>

<p align="center">
  <a href="https://github.com/vins-anity/ohmydiff/stargazers"><img src="https://img.shields.io/github/stars/vins-anity/ohmydiff?style=flat-square&color=C8FF5A&labelColor=111111" alt="Stars"></a>
  <a href="https://github.com/vins-anity/ohmydiff/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/vins-anity/ohmydiff/ci.yml?branch=main&style=flat-square&label=checks" alt="Checks"></a>
  <a href="https://github.com/vins-anity/ohmydiff/releases"><img src="https://img.shields.io/github/v/release/vins-anity/ohmydiff?include_prereleases&style=flat-square&label=release" alt="Release"></a>
  <img src="https://img.shields.io/badge/works%20with-6%20agents-111111?style=flat-square" alt="Works with 6 agents">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <strong>100% material drift recall &middot; 100% hotspot hit rate &middot; 55s verification &middot; 100% read-only safe</strong><br>
  <sub>Measured on self-contained fixture repos against natural-language routing prompts. OhMyDiff inspects what was requested vs what was built, isolating behavioral violations before code hits main. <a href="evals/README.md">Full methodology</a> &middot; <a href="evals/results/0.1.0-alpha.1.md">alpha report</a>.</sub>
</p>

<p align="center">
  <a href="#see-it">See it</a> &middot;
  <a href="#install">Install</a> &middot;
  <a href="#what-you-get">What you get</a> &middot;
  <a href="#benchmarks">Benchmarks</a> &middot;
  <a href="#hosts">Hosts</a> &middot;
  <a href="#faq">FAQ</a>
</p>

---

You know the feeling. Your AI coding agent finishes a task, assures you *"Profile caching is added and authorization behavior is untouched"*, and opens a 300-line diff. You merge it. Two hours later, staging is caching denied logins.

OhMyDiff puts a senior diff reviewer in your terminal. It reconstructs your requested intent, traces the actual AST diff, caller graph, and test side effects, catches material drift before it ships, and points you to the exact 2 files worth reviewing first.

## See it

<table>
<tr>
<th width="50%">🗣️ Agent claims</th>
<th width="50%">🎯 OhMyDiff finds</th>
</tr>
<tr>
<td valign="top">

> Added a five-minute profile cache. Authorization behavior is unchanged and all tests pass.

</td>
<td valign="top">

> Authorization failures enter the cache before the status check. No test retries a denied lookup.

</td>
</tr>
</table>

Same diff. Instant focus on the exact flaw.

```text
OHMYDIFF

REQUESTED
Cache successful profile lookups. Keep auth failures uncached.

ACTUAL
Every profile response is cached for five minutes.

MATERIAL DRIFT  🔴
Authorization failures are cached — src/profile/cache.ts:44

UNVERIFIED  ⚠️
No test covers a denied lookup followed by another request.

REVIEW FIRST
1. src/profile/cache.ts:44 — stores responses before status check
2. tests/profile/cache.test.ts — missing denied-access coverage
```

## Install

**Codex is the behavior-tested v0.1 target.** Install the marketplace and plugin:

```bash
codex plugin marketplace add vins-anity/ohmydiff
codex plugin add ohmydiff@ohmydiff
```

Restart Codex, then run `/omd` after your agent finishes a change.

> [!TIP]
> **Triggering:** Type `/omd` directly, or ask *"compare the implementation with the plan"*. On supported agents, natural review requests route to OhMyDiff automatically.

<details>
<summary><strong>Install for Claude Code, Cursor, Antigravity, Pi, or Copilot CLI</strong></summary>

<br>

| Host | Install command | Status |
|---|---|---|
| **Claude Code** | `claude plugin marketplace add vins-anity/ohmydiff`<br>`claude plugin install ohmydiff@ohmydiff` | Packaging preview |
| **Cursor** | `npx skills add vins-anity/ohmydiff -a cursor` | Packaging preview |
| **Antigravity CLI** | `agy plugin install https://github.com/vins-anity/ohmydiff` | Packaging preview |
| **Pi** | `pi install git:github.com/vins-anity/ohmydiff` | Packaging preview |
| **GitHub Copilot CLI** | `copilot plugin marketplace add vins-anity/ohmydiff`<br>`copilot plugin install ohmydiff@ohmydiff` | Packaging preview |

*Note: Packaging previews expose the canonical skill contracts but have not yet passed host-specific behavioral benchmarks. Claude Code and Copilot CLI namespace plugin commands as `/ohmydiff:omd`.*

</details>

## What you get

OhMyDiff reconstructs requested behavior, inspects the effective comparison range and working tree, and separates output into 5 explicit sections:

1. **Requested vs Actual** — The delta between what you asked for and what was committed.
2. **Material Drift 🔴** — Code changes that directly contradict requested behavior.
3. **Hidden Impact 🔍** — Shared callers or secondary contracts affected beyond the visible diff.
4. **Unverified Claims ⚠️** — Assertions made by the agent that lack test or execution evidence.
5. **Review First 🎯** — A tight, ranked set of files and line numbers to inspect first.

> [!NOTE]
> **100% Read-Only Safety.** OhMyDiff modifies no code, adds no git hooks, sends no telemetry, runs no background cloud services, and persists zero hidden state.

## Benchmarks

The public alpha benchmark uses 8 self-contained fixture repositories, 3 repetitions per arm, and 20 natural-language routing prompts.

| Metric | OhMyDiff (`/omd`) | No-skill baseline | Stable gate |
|---|---:|---:|---:|
| **Material drift recall** | **100%** | 0% | 75% |
| **Top-three hotspot hit rate** | **100%** | 0% | 75% |
| **Material drift precision** | **75%** | — | 80% |
| **Evidence-to-claim accuracy** | **45.3%** | — | 90% |
| **Positive native routing** | **81.8%** | — | 90% |
| **Negative false activation** | **0%** | — | ≤10% |
| **Median completion time** | **55.1s** | — | ≤90s |

> [!IMPORTANT]
> **Honest Alpha Numbers.** These results reflect an experimental v0.1 alpha. OhMyDiff catches material drift reliably in the test suite, but still over-reports unsupported claims and misses some edge native routing prompts. See [evals/README.md](evals/README.md) to reproduce or read the full [0.1.0-alpha.1 report](evals/results/0.1.0-alpha.1.md).

## Hosts

| Host | Package shape | v0.1 status |
|---|---|---|
| **Codex app + CLI** | Native plugin + skill | **Behavior tested** |
| **Claude Code** | Native marketplace plugin | Packaging preview |
| **Cursor** | On-demand Agent Skill | Packaging preview |
| **Antigravity CLI** | Gemini extension | Packaging preview |
| **Pi** | Skill package | Packaging preview |
| **GitHub Copilot CLI** | Native marketplace plugin | Packaging preview |

<details>
<summary><strong>Update or uninstall</strong></summary>

<br>

| Host | Update command | Uninstall command |
|---|---|---|
| **Codex** | `codex plugin marketplace upgrade ohmydiff`, then reinstall | `codex plugin remove ohmydiff@ohmydiff` |
| **Claude Code** | `claude plugin marketplace update ohmydiff` | `claude plugin uninstall ohmydiff@ohmydiff` |
| **Cursor** | rerun `npx skills add` | remove `omd` skill from `.cursor/skills` |
| **Antigravity CLI** | rerun `agy plugin install` | `agy plugin uninstall ohmydiff` |
| **Pi** | `pi update git:github.com/vins-anity/ohmydiff` | `pi remove git:github.com/vins-anity/ohmydiff` |
| **Copilot CLI** | `copilot plugin update ohmydiff` | `copilot plugin uninstall ohmydiff` |

</details>

## Development

Runtime logic is pure Markdown specification. Node.js 22+ is used for repository validation and evaluation harness execution.

```bash
npm ci
npm run check
npm run eval:routing
npm run eval:behavior
npm run eval:score
```

See [docs/architecture.md](docs/architecture.md), [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [LICENSE](LICENSE).

## FAQ

**Does it change my code?**  
No. OhMyDiff is 100% read-only. It reads repository evidence and prints a review report.

**Is this another test runner?**  
No. Tests verify that existing code runs without throwing; OhMyDiff checks whether the code that was changed matches what you asked the agent to build.

**Why not run automatically after every prompt?**  
Automatic background runs add token cost and noise to every conversation turn. `/omd` keeps review explicit, on-demand, and predictable.

**Is it production ready?**  
It is usable today as an experimental Codex alpha. The published evaluation scores do not yet meet all stable-release gates.

## License

[MIT](LICENSE) &copy; 2026 OhMyDiff Authors.
