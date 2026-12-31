# base-site: rules for every change (AI and human)

Full-stack app: `backend/` (Laravel 13, PHP 8.5, JWT) + `frontend/` (Vue 3.5, TypeScript, PrimeVue).

Read next:
- Backend work: `backend/AGENTS.md`, templates in `docs/conventions.md`
- Frontend work: `frontend/AGENTS.md`, templates in `docs/frontend-conventions.md`
- Before / After examples: `docs/readability-standards.md`

## Goal: code a reader understands quickly, and that is correct

1. One step per line. Name intermediate values instead of nesting calls.
2. Guard clauses and early return.
3. No side effects (DB write, API call, event) inside `??`, ternaries, `&&`, `||`.
4. No nested ternaries. Use `if`, `match`, or a lookup object.
5. No magic numbers or strings: name them. A default lives in one place only.
6. Self-explaining names, no abbreviations. Booleans: `is/has/can/should`.
7. Explicit types everywhere. Compare explicitly (`=== null`).
8. Comments are in English and explain WHY, never what.
9. Extract shared code at 2+ uses, not before. No new packages without asking.
10. User-facing text is never hardcoded: it exists in Vietnamese AND English (frontend `shared/i18n/messages`, backend `lang/`).

## Limits (split, or explain why not)

| Measure | Limit |
|---|---|
| Function length | 30 lines |
| Parameters | 4 in PHP (constructor DI excluded), 3 in TS; beyond that pass an object / DTO |
| Nesting depth | 2 |
| Terms in one condition | 2; extract a named predicate from 3 |
| File length | PHP class 200, `.ts` 200, `.vue` 250 |
| Cyclomatic complexity | 8 |

## Always

- Do not change URLs, status codes or the JSON envelope unless the task asks for it.
- Lock current behaviour with tests BEFORE refactoring. A bug fix ships with a test that reproduces it.
- Do not mix pure refactoring with behaviour changes in one commit.

## Definition of done

- [ ] Lint / format pass (commands in the backend and frontend rules)
- [ ] Static analysis / type-check pass
- [ ] Tests pass, new logic has new tests
- [ ] API contract unchanged, or the change is stated
- [ ] These rules / docs updated when a new pattern appears
- [ ] CI (`frontend` and `backend` jobs) is green on the pull request; never push straight to `main`
