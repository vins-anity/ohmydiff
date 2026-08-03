# Security Policy

## Supported versions

OhMyDiff is pre-release. Security fixes are applied only to the latest revision of the default branch until the first stable release.

## Report a vulnerability

Use GitHub's private security-advisory flow for this repository. Do not open a public issue for vulnerabilities, secrets, path traversal, unsafe hook behavior, or installation that modifies files it does not own.

Include the affected revision, operating system, host surface and version, reproduction steps, impact, and any suggested mitigation. Remove credentials, source code, transcripts, and personal data from reports unless they are essential and explicitly requested through the private channel.

## Security boundary

The MVP has no backend, telemetry, hooks, persistent state, or network runtime. Installation is managed by the host plugin system. OhMyDiff must never store source, prompts, answers, transcripts, credentials, or personal data.

Codex is the only behavior-supported host for v0.1. Claude Code and Cursor manifests are packaging previews until each passes an authenticated behavioral suite.
