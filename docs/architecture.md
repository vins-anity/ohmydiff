# Architecture

**Status:** Implemented v0.1 architecture.

OhMyDiff is an intent-to-diff verification skill, not a coding harness or developer assessment. It compares approved intent with the implemented behavior and available evidence, then produces a compact review map.

## Product Flow

```mermaid
flowchart LR
  Sources["Issue, specification, request, acceptance criteria"] --> Capture["Capture intent contract"]
  Diff["Final diff and surrounding flow"] --> Trace["Trace actual behavior"]
  Tests["Tests and observed commands"] --> Evidence["Map evidence"]
  Capture --> Compare["Compare intent with behavior"]
  Trace --> Compare
  Evidence --> Compare
  Compare --> Report["Matched · Drifted · Hidden · Unverified"]
  Report --> Decision{"Material decision unresolved?"}
  Decision -->|No| Done["Review map complete"]
  Decision -->|Yes| Ask["Ask one decision question"]
```

`omd` uses native skill routing in v0.1 and remains directly invokable as `/omd`. It does not run from a lifecycle hook or after every edit. The host remains responsible for planning, coding, testing, debugging, and tool execution. OhMyDiff performs read-only analysis and asks a question only when a product or engineering decision cannot be resolved from evidence.

## Canonical Skill

`skills/omd/SKILL.md` is the only behavioral entry point. Progressive references define:

- the intent-source hierarchy;
- the comparison rubric;
- the evidence and report format.

The command keeps the short `omd` identifier. Renaming the directory would add migration cost without changing the user outcome.

## Intent Sources and Implementation Evidence

Resolve requested intent from available sources in this order:

1. linked issue or ticket;
2. approved specification or plan;
3. current request and explicit amendments;
4. acceptance criteria;
5. repository documentation and ADRs;
6. relevant conversation context.

Do not silently choose between conflicting sources. Surface the conflict under `Decision needed` with evidence.

Separately trace actual behavior through the final diff, relevant callers and contracts, tests, and commands actually run. Implementation choices are evidence of what changed, not evidence of what was requested.

## Report Contract

Every report includes `Requested`, `Actual`, and `Review first`. Include `Matched`, `Material drift`, `Hidden impact`, `Unverified`, and `Decision needed` only when supported by material evidence.

Findings cite repository evidence such as `path:line`, a test, a command result, or an explicitly missing test. `Unverified` means an important implementation claim lacks adequate evidence; it does not mean the behavior is necessarily wrong. Speculative risks without a concrete trace are omitted.

The report never assigns an ownership score, quizzes the developer, certifies understanding, or returns pass/fail language.

## Native Packaging

One canonical skill is packaged through host-native metadata:

| Surface | v0.1 status | Package boundary |
| --- | --- | --- |
| Codex | **Evaluation target** | `.codex-plugin/plugin.json`, repository marketplace metadata, and OpenAI skill UI metadata |
| Cursor | **Packaging preview** | Thin `.cursor-plugin/plugin.json`; no host-specific behavior or evaluation claim |
| Claude Code | **Packaging preview** | Identity-only `.claude-plugin/plugin.json`; plugin-root skill discovery; no hooks |

The Claude shape follows the proven Superpowers pattern: plugin identity stays in `.claude-plugin/plugin.json`, behavior stays in root `skills/`, and local discovery can be checked with `claude --plugin-dir <checkout>`. Ponytail uses the same plugin-root convention but adds hooks for its persistent mode; OhMyDiff does not need those hooks.

Cursor and Claude manifests contain no copied workflow, lifecycle interception, state, or host-specific intent logic. They receive structural CI validation only and stay outside the primary README installation path.

## Verification

Deterministic Node.js checks validate syntax, links, skill structure, package versions, single-source behavior, scenario contracts, report parsing, scoring, and the 48-run execution plan. These checks prove package integrity, not model behavior.

Codex is the only v0.1 behavioral E2E target. Local manual acceptance has demonstrated plugin installation plus explicit and native skill selection; it is not a clean-session reliability claim. The public evaluation harness measures material-drift precision and recall, evidence mapping, review-hotspot quality, routing false positives, latency, output size, question policy, and report completeness. Raw transcripts stay private; only sanitized aggregates are published.

Claude can be validated locally for manifest correctness and skill discovery, following Superpowers' `--plugin-dir` approach. Without authenticated model access, OhMyDiff makes no Claude behavior claim. Cursor has the same packaging-preview boundary.

## Deferred

No v0.1 lifecycle hooks, persistent state, diff fingerprints, automatic post-edit execution, custom runtime, universal installer, fresh-context subagent, PR automation, or Antigravity package. Add one only after Codex evidence identifies a concrete missing capability.

> **Preserve cheap portability. Concentrate proof.**
