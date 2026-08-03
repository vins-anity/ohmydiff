# Host adapters

No guarded host adapter is implemented yet.

This directory documents the boundary so an empty host scaffold does not imply support. A new adapter must:

1. map host events and tools to the normalized OhMyDiff lifecycle;
2. package canonical skills without rewriting them;
3. avoid model calls in deterministic hooks;
4. support preview, owned-file tracking, bypass, recovery, and uninstall;
5. include contract tests and a clean-session acceptance receipt;
6. name exact host surfaces, versions, limitations, and a maintainer.

The Codex plugin currently packages advisory skills from the repository root. Guarded hooks belong here only after current-version acceptance testing proves their coverage.
