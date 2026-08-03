# Architecture

OhMyDiff is a narrow ownership layer, not a coding harness. Skills carry semantic behavior; deterministic core modules carry state and fingerprint mechanics; adapters only translate host events, paths, and tool names.

## Component model

```mermaid
flowchart LR
  Developer["Developer"] <--> Host["Existing coding host"]
  Host --> Skills["Ownership Defense and Review skills"]
  Skills --> Policies["Progressively loaded references"]
  Host -. future event mapping .-> Adapter["Thin host adapter"]
  Adapter --> Core["Deterministic state and fingerprint core"]
  Core --> LocalState["Local .ohmydiff state"]
  Evals["Behavior scenarios"] --> Skills
  Tests["Node tests"] --> Core
```

The host remains responsible for repository inspection, planning, editing, testing, and execution. OhMyDiff owns only the before-change Defense and after-diff Review.

## Ownership sequence

```mermaid
sequenceDiagram
  participant D as Developer
  participant O as OhMyDiff
  participant H as Coding host
  O->>H: Inspect repository facts
  O->>D: Ask for intent, risk, and proof
  D-->>O: Defend the decision
  O-->>H: Pass or explicit bypass
  H->>H: Implement and test
  O->>H: Inspect final diff
  O->>D: Ask for behavioral explanation
  D-->>O: Explain risk and debugging path
  O-->>H: Bind pass to fingerprint
```

## State model

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> DefenseRequired: consequential task
  DefenseRequired --> ImplementationOpen: pass or bypass
  ImplementationOpen --> ReviewRequired: mutation
  ReviewRequired --> Owned: pass plus fingerprint
  ReviewRequired --> Owned: explicit bypass
  Owned --> ReviewRequired: changed fingerprint
  Owned --> Idle: completion
  DefenseRequired --> Idle: cancel
  ImplementationOpen --> Idle: cancel
```

## Source-of-truth rules

- `skills/*/SKILL.md` and their references define behavior.
- `core/*.mjs` defines deterministic mechanics and never calls a model.
- `.codex-plugin/plugin.json` packages canonical skills without copying them.
- Future adapters must declare unsupported events instead of inventing parity.
- Runtime state is local, ignored, minimal, and contains no source, prompts, answers, transcripts, or secrets.

## Delivery stages

1. Prove explicit advisory workflows on controlled fixtures.
2. Measure implicit activation accuracy and friction.
3. Add one guarded adapter only after mutation coverage and bypass behavior pass clean-session acceptance tests.
4. Add another host only with a maintainer, contract tests, install/uninstall proof, and a current receipt.
