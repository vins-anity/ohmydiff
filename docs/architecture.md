# Architecture

OhMyDiff is an advisory ownership workflow, not a coding harness. One canonical Agent Skill selects and runs the least disruptive checkpoint; each supported host only packages that behavior through its native plugin contract.

## Components

```mermaid
flowchart LR
  Developer["Developer"] <--> Host["Codex, Cursor, or Claude Code"]
  Host --> Package["Native host manifest"]
  Package --> OMD["skills/omd/SKILL.md"]
  OMD --> Defense["Defense policy"]
  OMD --> Review["Review policy"]
  OMD --> Rubric["Consequence and pass criteria"]
  Fixtures["Behavior fixtures"] --> Checks["Node validation"]
  Checks --> OMD
  Checks --> Package
```

The host owns repository inspection, tools, rendering, editing, and execution. OMD owns checkpoint selection, ownership questions, evidence comparison, and result language.

## Checkpoint selection

```mermaid
flowchart TD
  Start["OMD invoked or matched"] --> Inspect["Inspect task, repository, and diff"]
  Inspect --> Low{"Low consequence?"}
  Low -->|Yes| Skip["not-required"]
  Low -->|No| Diff{"Consequential diff exists?"}
  Diff -->|Yes| Review["Ownership Review"]
  Diff -->|No| Defense["Ownership Defense"]
  Diff -->|Ambiguous| Ask["Ask one phase question"]
  Ask --> Review
  Ask --> Defense
```

Explicit `defend` and `review` requests override detection. Native structured choices are optional presentation; free-text teach-back is the portable ownership evidence. An explicit bypass is always reported as `bypassed`, never `owned`.

## Native packaging

| Host | Manifest behavior |
| --- | --- |
| Codex desktop | `.codex-plugin/plugin.json` declares `skills/` and OpenAI interface metadata. |
| Cursor IDE | `.cursor-plugin/plugin.json` declares `skills/` using Cursor's plugin schema. |
| Claude Code | `.claude-plugin/plugin.json` provides identity; Claude discovers plugin-root `skills/` by convention. |

The manifests share identity and version, not an identical schema. Behavioral prose must never be copied into them.

## Future adapters

A new host must fit one proven capability shape:

1. Native skill plugin: package the canonical skill.
2. In-process lifecycle plugin: add the smallest adapter required by the host.
3. Instructions-only surface: generate a compact fallback, label it instruction-tier, and protect it with drift tests.

No adapter ships without a maintainer, contract tests, installation and uninstall proof, a clean-session receipt, and explicit limitations. Guarded hooks and persistent state remain deferred until advisory pilot evidence justifies enforcement.
