# Project memory

## Product intent & audience

- App details not yet specified; project is a Vite + React codebase currently in setup/debug stage.
- User communicates in Indonesian (casual, brief); responses have been in Indonesian.

## Brand personality & voice

- No brand identity expressed yet; assistant has used plain, reassuring, step-by-step explanations in Indonesian.

## Visual design & UX direction

- Nothing established yet — no confirmed colors, typography, layout, or component choices.

## Decisions, constraints & rationale

- Project uses **bun** as its package manager; npm installs were attempted first and failed (corrupted npm cache was suspected).
- Resolution applied: cleared npm cache, reinstalled dependencies, and verified the build succeeds. Keep favoring bun for installs in this project.
- Debugging approach: distinguish environment/tooling failures from app-code failures before touching code.

## Open questions & assumptions

- Actual product purpose, features, and target users are still unknown.
- Assume `node_modules` state may have been fragile; verify installs if dependency errors reappear.