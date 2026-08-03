---
name: omd
description: Use OhMyDiff before consequential AI-assisted implementation or after a consequential diff exists to verify developer ownership of behavior, risk, evidence, and debugging paths.
license: MIT
---

# OhMyDiff

Inspect repository evidence before asking the developer to reason. Use the least disruptive ownership checkpoint that fits.

## Select the checkpoint

1. Honor an explicit `defend` or `review` request.
2. When a consequential diff exists, run Ownership Review from [the review workflow](references/review.md).
3. Before a consequential change exists, run Ownership Defense from [the defense workflow](references/defense.md).
4. For low-consequence work, return `not-required` with one short reason.
5. If Defense versus Review remains ambiguous after inspection, ask one choice question.

Begin with `OMD · Ownership Defense` or `OMD · Ownership Review` so the developer immediately understands what is happening.

Use native structured choices for classification when available. Require free-text teach-back for ownership evidence. Fall back to ordinary chat without weakening the workflow.

Apply [the consequence rubric](references/consequence.md) and [the pass criteria](references/pass-criteria.md). Ask one useful question at a time, correct only material gaps, and stop when another question would not change behavior, risk, evidence, or the result.

Do not ask the developer to recite facts that repository inspection can establish. Do not reveal the full explanation before the developer attempts it. Treat `I don't know` as a request for guided discovery, not failure.

An explicit bypass returns `bypassed`, never `owned`.
