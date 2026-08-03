# Repository Guidelines

## Project Structure & Module Organization

The public product lives in `skills/`, deterministic runtime primitives in `core/`, scenarios in `evals/`, tests in `tests/`, and engineering documentation in `docs/`. Root planning documents are private inputs and intentionally ignored. Treat `skills/*/SKILL.md` as behavioral truth; adapters may map host mechanics but must not rewrite the workflows.

`reference/` contains ignored comparison clones. Learn from them, but do not import code without checking its license and recording attribution in `NOTICE.md`.

## Build, Test, and Development Commands

Use Node.js 20+ and the committed npm lockfile:

```sh
npm ci                 # reproduce the locked development environment
npm run check          # validate source, skills, metadata, and tests
npm test               # run the Node test suite
npm run test:coverage  # run tests with built-in coverage reporting
```

## Coding Style & Naming Conventions

Write runtime code as dependency-free ESM JavaScript (`.mjs`) with JSDoc types. Prefer small modules, standard-library APIs, explicit validation, and reversible filesystem changes. Use two-space indentation for JavaScript, JSON, and YAML. Name portable skills `ohmydiff-defend` and `ohmydiff-review`; keep host-specific logic inside its adapter. Markdown should use descriptive headings, short paragraphs, and repository-relative paths.

## Testing Guidelines

Use the built-in `node:test` runner and name files `*.test.mjs`. Keep deterministic inputs under `tests/fixtures/`. Every behavioral instruction starts with a failing scenario, captures baseline behavior, adds the smallest change, and gains a regression fixture. Score material outcomes rather than prose style.

## Commit & Pull Request Guidelines

Use short Conventional Commit subjects such as `docs: clarify consequence policy` or `test: cover stale diff state`.

Behavior-changing pull requests must describe the observed problem, baseline and post-change evidence, host/model versions, alternatives considered, token or friction impact, and a human reviewer. Explain the full diff, disclose AI assistance, link related issues, and include screenshots only for visual changes. Never claim host compatibility without a current acceptance receipt.
