# OhMyDiff

> **AI wrote the diff. You own what ships.**

OhMyDiff (`omd`) is a small ownership checkpoint for consequential AI-assisted code changes. It works beside your coding agent instead of replacing it:

- **Ownership Defense** asks you to state the intended behavior, important risk, and proving evidence before implementation.
- **Ownership Review** asks you to explain the actual behavioral diff and first debugging path before completion.

OMD inspects repository facts itself. You reason about the decision. Low-consequence work exits quickly with `not-required`.

## Try the local plugin

The repository is pre-release. Until marketplace publication, clone it and use each host's local plugin flow:

| Surface | Local loading | Invoke |
| --- | --- | --- |
| Codex desktop | Add this checkout as a personal marketplace, install **OhMyDiff**, then start a new task | `$omd` |
| Cursor IDE | Link or copy this checkout to `~/.cursor/plugins/local/ohmydiff`, then reload the window | `/omd` |
| Claude Code | Run `claude --plugin-dir /absolute/path/to/ohmydiff` | `/ohmydiff:omd` |

Use `omd defend` or `omd review` to override automatic checkpoint selection.

### Defense example

```text
OMD · Ownership Defense

In your own words, what behavior must change, and what must remain unchanged?
```

### Review example

```text
OMD · Ownership Review

Describe what the system now does differently. Do not list files—explain the behavioral delta.
```

Native choices may classify risk or navigate context, but free-text teach-back remains the ownership evidence. When native question UI is unavailable, the same interaction continues in chat.

## Development

Requirements: Node.js 22+ and npm.

```sh
npm ci
npm run check
npm run test:coverage
```

The launch surfaces remain **experimental** until each passes installation, discovery, explicit and automatic activation, phase selection, fallback, and uninstall checks in clean sessions. Files existing on disk do not prove support.

See [architecture](docs/architecture.md), [contributing](CONTRIBUTING.md), [security](SECURITY.md), and the [MIT license](LICENSE).
