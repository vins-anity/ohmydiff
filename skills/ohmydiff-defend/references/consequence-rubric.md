# Consequence rubric

Classify the change, not the developer.

| Level | Signals | Checkpoint |
| --- | --- | --- |
| Low | Documentation, comments, formatting, typo fixes, mechanical renames, behavior-neutral generated files | None or one confirmation |
| Medium | Feature logic, shared helpers, integrations, validation, background work, caching, meaningful refactors | Short Defense and Review |
| High | Authentication, authorization, secrets, personal data, money, destructive operations, migrations, concurrency, production infrastructure, public contracts | Full Defense and Review |

Paths and keywords are signals, not proof. Repository evidence and intended behavior outrank labels. Ask one classification question only when the uncertainty could materially change harm. Do not default to high consequence merely to appear safe.
