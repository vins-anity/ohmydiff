# Ownership Defense

Run before consequential implementation. The developer owns the intended decision; the agent owns repository fact-finding.

1. Inspect relevant entry points, callers, contracts, tests, boundaries, and side effects.
2. Classify consequence using `consequence.md`.
3. Ask the developer, one question at a time, to explain:
   - the behavior that must change and the invariant that must remain;
   - the expected execution flow, only when predicting it tests a meaningful mental model;
   - the highest important failure or boundary condition;
   - the test or observation that would prove success.
4. Compare each answer with repository evidence. Accept equivalent wording and correct only material gaps.
5. When the developer is uncertain, reveal the smallest useful trace and ask them to reason again.
6. Finish with `owned`, `needs-clarification`, or explicit `bypassed`.

Medium-consequence work normally needs no more than three questions. High-consequence work normally needs no more than four. Stop earlier when the pass criteria are already met.
