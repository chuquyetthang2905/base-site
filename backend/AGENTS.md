# base-site backend: rules (general rules: ../AGENTS.md, templates: ../docs/conventions.md)

## Stack
Laravel 13, PHP 8.5, Docker (nginx, MySQL 8.4, Redis 7, queue + scheduler workers). TZ Asia/Ho_Chi_Minh.
Auth = JWT (php-open-source-saver/jwt-auth), guard `auth:api`. NOT Sanctum/Passport.

## Architecture: modular, action-based. No "Service" classes for business logic
`FormRequest (authorize + validate) -> Controller -> DTO -> Action (logic + events) -> Model / Repository`

- `app/Domains/<Module>/{Actions,DTOs,Enums,Events,Exceptions,Integrations,Listeners,Mail,Models,Repositories}`
- `Integrations/`: adapters to third-party APIs only (e.g. `GoogleIdTokenVerifier`).
- `app/Http/`: controllers, requests, resources, middleware. `app/Support/`: shared helpers.
- `app/Providers/DomainServiceProvider.php`: ALL repository bindings and Event => Listener maps.

## Layers
- FormRequest: authorization + validation, exposes `toDto()`. Controllers never call `validate()`.
- DTO: `final readonly`, typed promoted props. Never pass raw arrays to Actions.
- Controller: `final`, three linear steps: `$dto`, `$action->execute($dto)`, respond. No DB, no `if` on business rules, no try/catch.
  Exception: returning the authenticated user needs no Action.
- Action: `final readonly`, one public `execute()`. All business checks live here. Throws `DomainException` subclasses.
  Must not import Request, return JsonResponse or set cookies.
- Repository (interface + concrete, bound in DomainServiceProvider): required for joins, eager loads, row locks, bulk updates, cache.
- Slow work (mail, AI, reports): Event + Listener implementing `ShouldQueue`.

## PHP style
- `declare(strict_types=1)` in every file (Pint enforces it). Typed class constants.
- `$model->refresh()`, not `fresh()` (which is nullable). Config defaults live in `config/` only.
- `env()` only inside `config/`.

## API responses and messages
- Only `App\Support\Http\ApiResponse` builds JSON. Never `response()->json()`.
  Success `{success,message,data,meta?}`, error `{success,message,data:null,errors}`.
- Framework exceptions are mapped in `ApiExceptionRenderer`; business errors are `DomainException`s.
- Every message uses `__('api.…')` with keys in BOTH `lang/en` and `lang/vi`. Language follows `Accept-Language`, default `en`.

## Security invariants (do not weaken)
- Access JWT 15 min. Refresh token: HttpOnly cookie (path `/api/v1/auth`), only its SHA-256 hash is stored, rotated on every use.
- Replaying a ROTATED token revokes all the user's sessions. Revocation must be committed before throwing.
  Logout revokes without `rotated_at`, so it never triggers this.
- Every new protected route uses `auth:api` AND `active` (logout is the only exception).
- Public endpoints that accept credentials or tokens get a NAMED rate limiter (AppServiceProvider).
  Never `throttle:x,y`: it shares one counter per IP across routes.
- Behind a reverse proxy set `TRUSTED_PROXIES`, or all clients share one IP.
- Emails are lower-cased (User mutator); also lower-case input before lookups and `unique` rules.
- Login always performs a hash check (no user enumeration by timing) and returns one generic message.
- A Google identity is linked by verified email but never replaces another one.

## New feature = full set
FormRequest, DTO, Action, Controller method, Resource (+ model/migration/repository/event/exception as needed), route, Feature test.
Naming: `XxxRequest`, `XxxDTO`, `VerbNounAction`, `XxxResource`, `XxxRepository(+Interface)`, past-tense events, imperative listeners, dot.notation route names, snake_case DB.

## Quality gate
    docker compose exec php composer lint     # Pint (check) + Larastan level 6
    docker compose exec php composer format   # apply Pint
    docker compose exec php php artisan test
Tests run on SQLite, which ignores `lockForUpdate`: verify locking changes on MySQL by hand.
