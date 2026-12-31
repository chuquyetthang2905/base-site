# base-site frontend: rules (general rules: ../AGENTS.md, templates: ../docs/frontend-conventions.md)

## Stack
Vue 3.5 `<script setup lang="ts">`, TypeScript, Pinia setup stores, Vue Router, PrimeVue (auto-imported), vue-i18n, Axios, Vitest.
Node 24: run `nvm use` first (`.nvmrc`); older Node versions crash the tooling.

## Layout and boundaries
`src/app` (bootstrap, router) -> `src/features/<name>` -> `src/shared`. Never import upwards.
- View: page state, calls stores, shows toasts. Component: props in, events out.
- Composable: reusable stateful logic. Store: shared state. Service: HTTP only. Util: pure functions.

## Conventions
- Route names only from `ROUTE_NAMES`. Endpoints as constants in the `xxxApi.ts` service.
- Read responses with `unwrapApiResponse()`. API fields stay `snake_case`, TS identifiers `camelCase`.
- Forms: `FormField` + `useFormErrors` + pure validators in `utils/`. Mirrored backend limits are named constants.
- Toasts: `useAppToast()`. Errors: `parseApiError()`. Only views and view-level composables catch and report.
- Redirect targets from the URL go through `resolveSafeInternalRedirect()`.
- Text: `translate('key')` from `@/shared/i18n`, never `useI18n()` (its keys are not type-checked).
  Add each key to both `messages/vi.ts` and `messages/en.ts`. Validators return keys (`TranslatableMessage`), not text.
- New PrimeVue component with built-in text: add its Vietnamese texts to `app/providers/primevueLocale.ts`.
- Import order: vendor, `@/`, relative; `import type` for types. Explicit return types on named functions.
- Block order: script, template, style.
- Files: `XxxView.vue`, `XxxLayout.vue`, `useXxx.ts`, `xxxStore.ts`, `xxxApi.ts`, `__tests__/<file>.spec.ts`.

## Auth invariants (do not break)
- Access token in memory only.
- `authStore.refresh()` is the ONLY way to refresh: single-flight in the tab, Web Lock across tabs.
  A second refresh with the same cookie logs the user out everywhere.
- Clear the session on 401/403 from refresh only; network errors and 5xx keep it.
- `skipAuthRefresh` is for public endpoints. Logout is NOT public.

## Quality gate
    npm run type-check && npm run lint:check && npm run format:check
    npm run test:unit -- --run && npm run build
`npm run lint` and `npm run format` rewrite files.
