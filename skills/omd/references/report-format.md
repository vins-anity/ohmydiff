# Report Format

Use this compact structure:

```text
OHMYDIFF

REQUESTED
<intent contract in behavioral language>

ACTUAL
<implemented behavior in behavioral language>

MATCHED
<only supported matches>

MATERIAL DRIFT
<unexpected or conflicting behavior with evidence>

HIDDEN IMPACT
<traced effects outside the request with evidence>

UNVERIFIED
<important claims and the missing or inadequate evidence>

REVIEW FIRST
<ranked path:line hotspots with one-line reasons>

DECISION NEEDED
<one unresolved choice, only when required>
```

Always include `Requested`, `Actual`, and `Review first` for a material change. Omit any optional section with no supported content; do not fill it with generic reassurance. If no material drift exists, the matched behavior and change brief remain the useful output.

Write for behavior first and implementation second. Put each discrepancy on its own line, with that line citing `path:line`, a named test, a command result, or an explicitly missing test. Distinguish “not verified” from “incorrect.”

Keep `Review first` to the smallest useful set, normally one to five locations. Explain why each location controls a decision, shared behavior, or unsupported claim.

If a decision is required, ask one question after the report with concrete options such as accept and update intent, revise implementation, inspect evidence, or leave unresolved. Do not ask comprehension questions or assign a result to the developer.
