# Repository Guidelines

## Project Structure & Module Organization

OhMyDiff is a natively discoverable intent-to-diff Agent Skill that also supports direct `/omd` invocation. `skills/omd/SKILL.md` is the only behavioral entry point; intent, comparison, and reporting rules live in `skills/omd/references/`. Codex metadata is in `.codex-plugin/` and `skills/omd/agents/`. `.cursor-plugin/` and `.claude-plugin/` are unverified packaging previews. Validation scripts live in `scripts/`, deterministic contracts in `tests/`, scenarios in `evals/`, and public architecture in `docs/architecture.md`.

`reference/` contains ignored comparison clones. Learn from their implementation patterns, but check licenses and record substantial reuse in `NOTICE.md`.

## Reference-First Workflow

Before changing a manifest, skill, evaluation, installer, or contributor rule, inspect the closest implementation in `reference/` and current official host documentation. Reuse a proven shape when it fits and document necessary divergence. Never infer a host contract from naming or copy product identity and tuned behavior.

## Build, Test, and Development Commands

Use Node.js 22+ with npm and the committed lockfile:

```sh
npm ci                 # install the locked environment
npm run check          # run source, link, skill, metadata, and test checks
npm test               # run node:test contracts
npm run eval:behavior -- --dry-run  # validate the 48-run behavior plan
npm run eval:routing -- --dry-run   # validate the routing corpus
```

Run `git diff --check` before committing.

## Coding Style & Naming Conventions

Keep behavior host-neutral and dependency-free. Use two-space indentation for JavaScript, JSON, and YAML. Write ESM `.mjs` scripts with Node standard-library APIs. Name tests `*.test.mjs` and fixtures with descriptive kebab-case names. Do not duplicate skill prose in manifests or add runtime code without a demonstrated product need.

## Testing Guidelines

Every behavior change needs a failing scenario and expected discrepancy-report contract. Test intent extraction, drift categories, evidence mapping, review hotspots, false positives, and the one-question limit—not exact prose. Codex is the only v0.1 behavioral target. Cursor and Claude remain packaging previews until clean-session acceptance evidence exists.

## Commit & Pull Request Guidelines

Use atomic Conventional Commits such as `refactor: tighten hidden-impact analysis` or `test: cover conflicting intent sources`. Each commit must remain green and contain one reviewable concern. Pull requests should link the motivating issue, show before-and-after evidence, list host/model versions, disclose AI assistance, and state limitations.
