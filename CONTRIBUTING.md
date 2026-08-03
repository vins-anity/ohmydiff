# Contributing to OhMyDiff

Thank you for helping build a small, evidence-led ownership layer.

## Start with the boundary

Core accepts work on Ownership Defense, Ownership Review, consequence policy, native packaging, installation, and evaluation. General coding methodologies, agent personas, memory, dashboards, and unrelated skills belong elsewhere.

## Development workflow

1. Open or link an issue describing an observable problem.
2. For behavior changes, capture the baseline failure before editing a skill.
3. Make the smallest change that addresses the failure.
4. Add a deterministic test or behavior fixture.
5. Run `npm run check`.
6. Explain the evidence and limitations in the pull request.

Use Node.js 22+ and the committed npm lockfile. Keep `skills/omd/` as the only behavioral source; host manifests may reference it but must not duplicate its prose.

Use Conventional Commit subjects such as `feat: clarify review evidence` or `fix: route existing diffs to review`.

## Behavior-changing pull requests

Include:

- the original task or pressure case;
- host, model, and versions;
- baseline and changed behavior;
- at least three changed runs when practical;
- activation, token, time, and friction impact;
- alternatives considered;
- a human reviewer who read the complete diff.

AI assistance is welcome. Disclose the model and harness used, review every changed line, and be prepared to explain the contribution. “Improves the prompt” is not sufficient evidence.

## New adapters

An adapter needs a current host owner, capability mapping, install and uninstall documentation, deterministic contract tests, a clean-session transcript, an acceptance receipt, and explicit limitations. Prefer a native skill plugin. Add lifecycle code or generated instruction copies only when the host requires them, and protect every copy against drift. Files existing on disk do not prove integration.
