# Security Policy

## Supported versions

OhMyDiff is pre-release. Security fixes are applied only to the latest revision of the default branch until the first stable release.

## Report a vulnerability

Use GitHub's private security-advisory flow for this repository. Do not open a public issue for vulnerabilities, secrets, path traversal, unsafe hook behavior, or installation that modifies files it does not own.

Include the affected revision, operating system, host surface and version, reproduction steps, impact, and any suggested mitigation. Remove credentials, source code, transcripts, and personal data from reports unless they are essential and explicitly requested through the private channel.

## Security boundary

The MVP has no backend, telemetry, or network runtime. Future hooks and installers must use confined paths, avoid following symlinks, record owned files, support uninstall, fail recoverably, and never store source, prompts, answers, transcripts, or secrets in OhMyDiff state.

No host is considered guarded until current-version acceptance tests verify blocking, bypass, stale-state recovery, and uninstall behavior.
