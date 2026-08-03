# Comparison Rubric

Classify behavioral claims, not file changes:

- **Matched:** implemented behavior directly satisfies stated intent and preserves known invariants.
- **Material drift:** behavior contradicts, expands, narrows, or otherwise changes an approved intent or non-goal.
- **Hidden impact:** a traced side effect outside the request changes shared callers, defaults, contracts, persistence, security, operations, or failure behavior.
- **Unverified:** an important behavior claim lacks a test or observation capable of proving it.

One behavior may belong to more than one category. A hidden impact can also be intentional; report it until intent evidence establishes that decision.

Evidence must show the relationship, not merely mention a nearby file. Trace changed code to the affected behavior and map tests to the claim they prove. A passing suite is not evidence for a specific claim unless a relevant test or observation covers it.

Ignore formatting, naming, generated artifacts, and implementation details that do not materially alter behavior, risk, scope, or evidence. Do not convert possible risks into findings without a concrete code path, contract, or missing-evidence claim.

Rank review hotspots by consequence, scope divergence, shared blast radius, and evidence uncertainty. Prefer the first decision-bearing line or contract over a list of every changed file.
