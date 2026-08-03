# Pass Criteria

## Defense

Defense passes when the developer can materially state:

- the intended behavioral change and preserved invariant;
- the actual or plausible execution flow;
- the highest important failure or boundary condition;
- evidence that would demonstrate success.

## Review

Review passes when the developer can materially state:

- the actual behavioral delta;
- a changed contract, side effect, or data flow;
- one meaningful risk or failure path and its evidence;
- a plausible first debugging location.

Exact file names, syntax, exhaustive implementation detail, or agreement with the agent's preferred design are not required. A materially wrong behavior model, omitted consequential side effect, implausible debugging path, or evidence that cannot prove the stated risk requires clarification.
