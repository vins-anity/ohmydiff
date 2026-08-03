# Intent Sources

Inspect available sources in this order:

1. linked issue or ticket;
2. approved specification or plan;
3. current request and explicit amendments;
4. acceptance criteria;
5. repository documentation and ADRs;
6. relevant conversation context.

Synthesize an internal contract with five fields: goal, expected behavior, invariants, non-goals, and expected evidence. Do not ask the developer to fill out that contract when the sources already answer it.

Treat explicit later amendments as changes to intent, not drift. When authoritative sources conflict and recency or approval does not resolve them, preserve both claims and surface the conflict under `Decision needed`. Ask at most one concrete choice question after presenting the report.

When intent is too thin to compare material behavior, state which source is missing and ask only the decision that blocks comparison. Do not invent requirements from implementation choices.
