# Contributing to OhMyDiff

Thank you for helping make AI-generated changes easier to verify.

## Start with the boundary

Core accepts work on intent extraction, behavioral comparison, scope-drift detection, hidden-impact tracing, evidence mapping, review-hotspot ranking, Codex evaluations, and thin native packaging. General coding methodologies, developer assessment, hooks, memory, dashboards, and unrelated skills belong elsewhere.

## Development workflow

1. Open or link an issue describing an observable report failure.
2. Capture the baseline failure before editing `skills/omd/`.
3. Inspect the closest pattern in `reference/` and current host documentation.
4. Make the smallest change that fixes the failure.
5. Add or update a deterministic scenario contract.
6. Run `npm run check` and `git diff --check`.
7. Commit one green concern with a Conventional Commit subject.

Use Node.js 22+ and the committed npm lockfile. Keep `skills/omd/` as the only behavioral source; manifests may package it but must not duplicate its prose.

## Behavior-changing pull requests

Include:

- the task, intent sources, and final diff shape;
- the material report failure;
- host, model, and versions;
- baseline and changed outputs;
- at least three changed runs when practical;
- false-positive, token, latency, and question-count impact;
- alternatives considered;
- a human reviewer who read the complete diff.

AI assistance is welcome. Disclose the model and harness, review every changed line, and be prepared to explain the evidence. “Improves the prompt” is not sufficient.

## Host packaging

Codex is the sole v0.1 behavioral evaluation target. Cursor and Claude Code changes are accepted only as thin packaging fixes until a maintainer supplies current clean-session evidence. New host work requires a real user need, current source inspection, structural tests, install/uninstall proof, and explicit limitations. Files on disk do not prove support.
