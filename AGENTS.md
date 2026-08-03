# Repository Guidelines

## Project Structure & Module Organization

OhMyDiff is a portable advisory Agent Skill. `skills/omd/SKILL.md` is the behavioral entry point; its focused policies live in `skills/omd/references/`. Native package metadata is kept in `.codex-plugin/`, `.cursor-plugin/`, and `.claude-plugin/`. Validation scripts live in `scripts/`, contract tests in `tests/`, behavior scenarios in `evals/`, and public engineering documentation in `docs/`.

`reference/` contains ignored comparison clones. Learn from their patterns, but check licenses and record substantial reuse in `NOTICE.md`.

## Reference-First Workflow

Before designing a manifest, adapter, evaluation, installer, or contributor rule, inspect the closest implementation in `reference/` and the current host documentation. Reuse a proven repository pattern when it fits; document why OhMyDiff differs when it does not. Never infer a host contract from naming alone, and never copy behavior or branding without license review.

## Build, Test, and Development Commands

Use Node.js 22+ with npm and the committed lockfile:

```sh
npm ci                 # install the locked environment
npm run check          # run syntax, link, skill, metadata, and test checks
npm test               # run tests with node:test
npm run test:coverage  # include built-in coverage output
```

Run `git diff --check` before committing to catch whitespace errors.

## Coding Style & Naming Conventions

Keep behavior host-neutral and dependency-free. Use two-space indentation for JavaScript, JSON, and YAML. Write scripts and tests as ESM `.mjs` files using Node standard-library APIs. Name tests `*.test.mjs` and behavior fixtures with descriptive kebab-case names.

Do not duplicate skill prose in manifests or host adapters. Prefer deleting speculative runtime code over scaffolding features without a proven host requirement.

## Testing Guidelines

Every behavior change needs a scenario that captures the baseline failure and expected result. Test outcomes such as phase selection, consequence classification, fallback, and result language—not exact prose. A host is supported only after clean-session install, discovery, activation, fallback, and uninstall evidence; files on disk are not proof.

## Commit & Pull Request Guidelines

Use short Conventional Commit subjects, for example `feat: clarify review evidence` or `test: cover defense bypass`. Pull requests should link the motivating issue, describe behavioral impact, list host/model versions, show before-and-after evidence, disclose AI assistance, and name limitations. Add screenshots only when presentation changes.
