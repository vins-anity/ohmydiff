---
name: ohmydiff-review
description: Use after a consequential AI-assisted diff exists and before completion when behavior, contracts, data flow, integrations, operations, or security changed.
license: MIT
---

# Ownership Review

Bind the developer's explanation to the diff that actually exists, not the implementation that was expected.

## Workflow

1. Inspect the final diff and enough surrounding code to identify changed behavior, contracts, side effects, data flow, failure paths, and evidence.
2. Ask the developer, one question at a time:
   - What changed in behavior, not only in files?
   - Which contract, side effect, or data flow is now different?
   - What would you inspect first if this failed?
   - Which test or observation covers the riskiest path?
3. Compare the explanation with the actual diff using [the diff policy](references/diff-policy.md). Surface only material omissions or incorrect claims.
4. Ask for a corrected explanation when a gap affects safe ownership. Use minimal guided discovery when the developer is uncertain.
5. Apply [the pass criteria](references/pass-criteria.md). When deterministic runtime is available, bind the result to the current diff fingerprint.

Do not provide the full explanation before the developer attempts it. An explicit bypass remains available and must not be presented as owned.

## Completion

Complete only with a materially accurate Review or an explicit `bypassed` result. A consequential fingerprint change makes a prior pass stale.
