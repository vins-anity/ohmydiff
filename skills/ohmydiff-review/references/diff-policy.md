# Diff policy

Review behavior before implementation detail. Trace:

- changed inputs and outputs;
- contracts and invariants;
- persisted or emitted side effects;
- error, retry, and boundary behavior;
- security and data-handling consequences;
- tests or observations that cover the meaningful risk.

Ignore harmless terminology differences. Require clarification for an incorrect behavioral claim, omitted consequential side effect, wrong debugging path, or evidence that cannot prove the stated risk.
