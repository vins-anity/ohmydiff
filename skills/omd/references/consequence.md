# Consequence Rubric

- **Low:** wording, formatting, comments, or mechanical changes with no meaningful behavioral, security, data, contract, operational, or destructive effect. Return `not-required`; ask at most one question when classification is uncertain.
- **Medium:** contained behavior, state, persistence, API, dependency, integration, or operational changes with recoverable failure. Use a short checkpoint, normally two or three questions.
- **High:** authentication, authorization, secrets, money, destructive operations, irreversible data changes, public contracts, compliance, production infrastructure, or broad blast radius. Use three or four focused questions and require an explicit result.

Use task intent and repository evidence together. Choose the higher level only when uncertainty could materially increase harm; do not inflate consequence to appear safe.
