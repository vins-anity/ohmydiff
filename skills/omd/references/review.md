# Ownership Review

Run against the diff that actually exists, not the implementation that was expected.

1. Inspect the final diff and enough surrounding code to identify changed behavior, contracts, side effects, data flow, failure paths, security consequences, and evidence.
2. Ask the developer, one question at a time, to explain:
   - the behavioral delta rather than a file list;
   - the changed contract, side effect, or data flow;
   - the highest meaningful risk and its covering evidence;
   - the first place they would inspect if the change failed.
3. Compare the explanation with the actual diff. Ignore terminology differences; surface incorrect behavior claims and consequential omissions.
4. Ask for a corrected explanation only when a gap affects safe ownership. Use minimal guided discovery when needed.
5. Finish with `owned`, `needs-clarification`, or explicit `bypassed`.

When deterministic fingerprinting is available, an `owned` result applies only to the reviewed fingerprint. A consequential change makes the result stale. Without fingerprinting, state that the result is advisory.
