# OhMyDiff

> **AI wrote the diff. You own what ships.**

OhMyDiff is an early open-source experiment for keeping developers attached to consequential AI-assisted changes. It adds two focused checkpoints without replacing the coding agent, test suite, or engineering workflow:

- **Ownership Defense**: state the intended behavior, important risk, and proving evidence before implementation.
- **Ownership Review**: explain the actual behavioral diff and debugging path before completion.

The current repository is a runnable advisory foundation. It includes portable Agent Skills, deterministic state and fingerprint primitives, evaluation fixtures, and a local Codex plugin package. It does **not** yet claim that guarded enforcement or any host integration is verified.

## Quick start

Requirements: Node.js 20+ and npm.

```sh
npm ci
npm run check
```

For repo-local skill discovery, compatible hosts can load the skills from `skills/`. Codex plugin metadata is available at `.codex-plugin/plugin.json`; see [compatibility status](docs/compatibility.md) before treating any surface as supported.

## Architecture

Behavior stays in `skills/`. Deterministic, host-neutral primitives stay in `core/`. Future adapters may translate lifecycle events and tools, but cannot rewrite the checkpoint behavior.

See [architecture and diagrams](docs/architecture.md), [product decision](docs/product-decision.md), [reference audit](docs/reference-audit.md), [evaluation method](docs/evaluation.md), and [contribution rules](CONTRIBUTING.md).

## Project status

OhMyDiff is pre-release. The product thesis is worth testing, but utility is not proven until controlled evaluations show better observable ownership with tolerable friction and real users keep it enabled.

## License

MIT. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
