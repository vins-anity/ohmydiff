---
name: ohmydiff-defend
description: Use before consequential AI-assisted changes involving behavior, contracts, data, integrations, operations, security, or destructive actions.
license: MIT
---

# Ownership Defense

Keep the developer attached to the decision before implementation. Inspect repository facts yourself; ask the developer to reason about intent, tradeoffs, risk, and proof.

## Workflow

1. Inspect the relevant entry points, callers, contracts, tests, boundaries, and side effects.
2. Classify consequence using [the consequence rubric](references/consequence-rubric.md). Low-consequence work may return `not-required` immediately.
3. Ask one useful question at a time, following [the question policy](references/question-policy.md):
   - What behavior must change, and what must remain unchanged?
   - Before revealing the trace, where does the developer expect the flow to begin? Ask only when the prediction tests a meaningful mental model.
   - Which failure or boundary condition matters most?
   - What test or observation would prove success?
4. Compare each answer with repository evidence. Correct only material gaps. Different wording is acceptable.
5. If the developer says they do not know, reveal the minimum useful trace and ask for an updated model.
6. Finish using [the pass criteria](references/pass-criteria.md), then return control to the host workflow.

Do not reveal the recommended decision before the developer attempts the reasoning. An explicit bypass is always allowed and must not be described as a pass.

## Completion

Complete only with `not-required`, a materially accurate Defense, or an explicit `bypassed` result.
