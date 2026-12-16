# Kế hoạch Refactor Toàn diện & Bổ sung Rules — `base-site`

> **Mục tiêu cốt lõi**: Làm cho toàn bộ codebase **Frontend & Backend** đạt độ **tường minh (explicit), dễ đọc nhanh (scannable)**, áp dụng các chuẩn code sạch hiện đại, tối ưu hiệu năng/concurrency, sửa các lỗi tiềm ẩn vừa phát hiện và đồng bộ hệ thống AI rules + linter tự động — đồng thời **giữ nguyên 100% API contract** và cơ chế xác thực hiện có.
>
> **Trạng thái 2026-12-16: ĐÃ THỰC HIỆN.** Quyết định mục 6: làm cả (a)–(f); message BE song ngữ theo `Accept-Language`; cài Larastan level 6; mục 1–3, 7 theo đề xuất. Lệch so với plan: `routeNames.ts` đặt ở `shared/router/`; thêm cột `refresh_tokens.rotated_at`; bỏ `GetAuthenticatedUserAction`; logout được phép auto-refresh. Chưa làm: xóa asset web mặc định của backend (`welcome.blade.php`, `vite.config.js`, `package.json`). Rule hiện hành là `AGENTS.md`, file này chỉ còn giá trị lịch sử.
>
> **Cập nhật 2026-12-16**: Đã review plan, xem **mục 7** (điều chỉnh kỹ thuật, bug mới, phạm vi còn thiếu, rule định lượng, thứ tự thực thi) và các điểm cần xác nhận mới ở **mục 6 (4–7)**. Mục 7 được ưu tiên khi mâu thuẫn với Phase 1–4.

---

## 1. Tổng quan công nghệ & Kiến trúc hiện tại

### 1.1 Backend (`backend/`)
- **Nền tảng**: PHP `^8.5` (runtime `8.5.13`), Laravel `^13.17`.
- **Xác thực & Bảo mật**:
  - JWT qua `php-open-source-saver/jwt-auth ^2.8`, guard mặc định `auth:api` (access token TTL `15` phút).
  - Rotating Refresh Token lưu trong HttpOnly cookie (`refresh_token`, path `/api/v1/auth`, `SameSite=Strict`, lưu dưới dạng SHA-256 hash trong bảng `refresh_tokens`, TTL mặc định `30` ngày).
- **OAuth**: Google Identity Services ID Token được backend xác thực qua endpoint `https://oauth2.googleapis.com/tokeninfo`.
- **Hạ tầng Docker (`docker-compose.yml`)**: `nginx:1.27-alpine`, `php` (PHP-FPM), `mysql:8.4`, `redis:7-alpine`, `queue` (`php artisan queue:listen`).
- **Kiểm thử & Style**: PHPUnit `^12.5.12` (chạy test với SQLite `:memory:`), Laravel Pint `^1.27`.
- **Kiến trúc**: Modular Action-Based (DDD-lite), luồng một chiều:
  `FormRequest (authorize + validate + toDto) -> Controller -> DTO -> Action (logic + events) -> Model / Repository`.
  Mọi repository bindings và Event → Listener được đăng ký tập trung tại `backend/app/Providers/DomainServiceProvider.php`.

### 1.2 Frontend (`frontend/`)
- **Nền tảng**: Vue `^3.5.42` (`<script setup lang="ts">`), TypeScript `~6.0.0`, Vite `^8.2.2`, Node.js 24 LTS (`v24.23.0`).
- **Quản lý trạng thái**: Pinia `^4.0.3` (Composition API setup store, lưu `accessToken` trong bộ nhớ RAM).
- **Định tuyến**: Vue Router `^5.3.1` (HTML5 history mode, meta guards `requiresAuth` / `guestOnly`).
- **Giao diện (UI)**: PrimeVue `^4.5.5` + `@primeuix/themes ^2.0.3` (Noir/Zinc custom preset trên nền Aura) + `primeicons ^7.0.0` + `unplugin-vue-components ^32.1.0` (`PrimeVueResolver` auto-import).
- **HTTP Client**: Axios `^1.22.0` (`withCredentials: true`, interceptor gắn Bearer token và xử lý single-flight refresh khi gặp `401`).
- **Kiểm thử & Chất lượng code**: `vue-tsc ^3.3.11`, `oxlint ~1.82.0`, `eslint ^10.10.0` (`eslint-plugin-vue`, `@vue/eslint-config-typescript`, `@vitest/eslint-plugin`), `prettier 3.9.6`, `vitest ^4.1.11` + `jsdom` + `@vue/test-utils`.
- **Kiến trúc**: Feature-based (`src/app`, `src/features/<module>`, `src/shared`).

---

## 2. Luồng hoạt động End-to-End (System Flows)

```mermaid
sequenceDiagram
    autonumber
    participant Browser as Browser / Vue App
    participant Router as Vue Router Guard
    participant Store as Pinia authStore
    participant HTTP as Axios httpClient
    participant API as Laravel API (/api/v1)
    participant Queue as Redis Queue Worker

    Note over Browser,API: 1. Bootstrap & Route Guard
    Browser->>Router: Điều hướng route
    Router->>Store: bootstrap() (nếu !initialized)
    Store->>API: POST /auth/refresh (HttpOnly cookie)
    API-->>Store: 200 AuthSession + Rotate cookie (hoặc 401)
    Router-->>Browser: Cho phép vào route hoặc redirect auth.login / dashboard.home

    Note over Browser,Queue: 2. Đăng ký (Register)
    Browser->>API: POST /auth/register (RegisterRequest)
    API->>Queue: Dispatch UserRegistered -> SendWelcomeEmail (ShouldQueue)
    API-->>Browser: 201 Created (UserResource, không cấp session) -> chuyển /login?email=...

    Note over Browser,API: 3. Đăng nhập Email/Password hoặc Google
    Browser->>API: POST /auth/login hoặc POST /auth/google
    API-->>Store: 200 AuthSession (access_token + user) + Set-Cookie refresh_token
    Store-->>Browser: Lưu accessToken vào RAM -> chuyển trang đích

    Note over Browser,API: 4. Protected Request & Auto-Refresh khi 401
    Browser->>HTTP: Gọi API protected (vd GET /auth/me)
    HTTP->>API: Gắn Authorization: Bearer <token>
    API-->>HTTP: 401 Unauthorized
    HTTP->>Store: Single-flight refreshSession() -> POST /auth/refresh
    API-->>HTTP: 200 Access token mới + Rotate refresh cookie
    HTTP->>API: Retry request ban đầu với Bearer token mới

    Note over Browser,API: 5. Đăng xuất (Logout)
    Browser->>API: POST /auth/logout (Bearer + refresh_token cookie)
    API-->>Browser: Blacklist JWT + Revoke refresh token + Forget cookie
    Store-->>Browser: clearSession() -> redirect auth.login
```

### Chi tiết 6 luồng chính
1. **Bootstrap & Route Guard**: `main.ts` gọi `configureHttpAuth(...)` kết nối Axios với `authStore` và `router`. Khi điều hướng, `guards.ts` gọi `authStore.bootstrap()` để gửi `POST /api/v1/auth/refresh` (kèm HttpOnly cookie), phục hồi `accessToken` trong RAM nếu cookie còn hạn, sau đó kiểm tra `to.meta.requiresAuth` và `to.meta.guestOnly`.
2. **Đăng ký (`Register`)**: `RegisterView.vue` → `RegisterForm.vue` → `POST /api/v1/auth/register` → `RegisterRequest` → `AuthController::register` → `RegisterUserAction` → tạo `User` → dispatch `UserRegistered` → `SendWelcomeEmail` (`ShouldQueue` trên Redis) gửi `WelcomeMail` → trả `201 Created` (`UserResource`, chưa mở session) → FE chuyển về `/login?email=...`.
3. **Đăng nhập Email/Password (`Login`)**: `LoginView.vue` → `LoginForm.vue` → `POST /api/v1/auth/login` → `LoginRequest` → `AuthController::login` → `LoginUserAction` kiểm tra mật khẩu & `isActive()` → `IssueAuthSessionAction` → trả `200 OK` (`AuthSessionResource`) + đính kèm HttpOnly cookie `refresh_token`.
4. **Đăng nhập Google (`Google Sign-In`)**: `GoogleSignInButton.vue` (`useGoogleAuth.ts` nạp Google Identity Services script) → nhận `credential` → `POST /api/v1/auth/google` → `GoogleLoginRequest` → `LoginWithGoogleAction` → `GoogleIdTokenVerifier::verify()` → tìm user theo `google_id`, hoặc liên kết account có cùng `email`, hoặc tạo user mới + dispatch `UserRegistered` → kiểm tra `isActive()` → `IssueAuthSessionAction`.
5. **Tự động Refresh Token khi gặp 401**: Interceptor request gắn `Authorization: Bearer`. Khi gặp `401`, interceptor response gom các request lỗi đồng thời vào cùng một `refreshPromise`, gọi `POST /api/v1/auth/refresh`; BE thu hồi token cũ và cấp cặp access/refresh token mới (token rotation), FE gắn token mới và retry request ban đầu. Nếu refresh thất bại, `onUnauthorized()` xóa session và đưa về `auth.login`.
6. **Đăng xuất (`Logout`)**: `HomeView.vue` / `AdminLayout.vue` → `POST /api/v1/auth/logout` (`auth:api`) → `LogoutRequest` → `LogoutUserAction` (blacklist JWT + revoke refresh token hash) → xóa HttpOnly cookie (`RefreshTokenCookie::forget()`) → FE xóa session trong RAM và chuyển về `auth.login`.

---

## 3. Kết quả kiểm tra hiện trạng (Baseline Audit Findings)

### 3.1 Kết quả chạy công cụ kiểm tra baseline
- **Frontend Unit Tests (`vitest --run`)**: PASS — 2 files, 9 tests.
- **Frontend Type-check (`vue-tsc --build`)**: PASS — 0 lỗi.
- **Frontend Lint (`npm run lint`)**: **FAIL** — 6 lỗi `oxlint` (`vitest(require-mock-type-parameters)`) trong `frontend/src/features/auth/stores/__tests__/authStore.spec.ts`.
- **Backend Tests (`php artisan test`)**: PASS — 12 tests (35 assertions).
- **Backend Pint (`./vendor/bin/pint --test`)**: **FAIL** — 4 lỗi style across 70 files (`AuthException.php`, `ApiResponseTrait.php`, `bootstrap/app.php`, `config/jwt.php`) và chưa có `pint.json`.

### 3.2 Bug tiềm ẩn & Edge cases cần xử lý
1. **[BE - Security] `backend/app/Domains/Auth/Services/GoogleIdTokenVerifier.php:27`**:
   Nếu biến môi trường `GOOGLE_CLIENT_ID` chưa cấu hình (`null`) và payload thiếu `aud` (`null`), biểu thức `($data['aud'] ?? null) !== config('services.google.client_id')` trở thành `null !== null` (`false`) → vượt qua bước kiểm tra audience.
2. **[BE - Concurrency & Query] `backend/app/Domains/Auth/Actions/RefreshTokenAction.php`**:
   Chưa bọc `DB::transaction` + `lockForUpdate()` khi rotate refresh token (hai request refresh song song có thể cùng vượt qua kiểm tra `isRevoked()`), và truy cập `$token->user` gây query lazy-load riêng biệt.
3. **[FE - UX Bug] `frontend/src/features/auth/components/LoginForm.vue` & `RegisterForm.vue`**:
   `clearError(field)` chỉ xóa `localErrors[field]`, không xóa lỗi tương ứng trong `props.serverErrors`, khiến lỗi 422 từ server (ví dụ email đã tồn tại) vẫn hiển thị viền đỏ dù người dùng đã sửa input.
4. **[FE - Error Handling Bug] `frontend/src/features/dashboard/views/HomeView.vue`**:
   `handleLogout()` không bắt lỗi từ `authStore.logout()` (vốn rethrow lỗi mạng sau khi đã `clearSession()`), khiến `router.replace({ name: 'auth.login' })` không chạy khi BE lỗi mạng — người dùng bị kẹt ở màn hình Dashboard với dữ liệu user rỗng.
5. **[FE - Concurrency] `frontend/src/features/auth/stores/authStore.ts`**:
   `bootstrap()` kiểm tra `if (initialized.value)` nhưng chưa deduplicate promise đang chạy; nếu hai nơi gọi song song trước khi `finally` hoàn tất sẽ bắn hai request `POST /auth/refresh` (làm hỏng token rotation).
6. **[FE - Lifecycle Race] `frontend/src/features/auth/components/GoogleSignInButton.vue`**:
   `onMounted(async () => ...)` không kiểm tra component còn mounted hay không sau `await loadGoogleScript()` / `renderGoogleButton()`.

### 3.3 Các điểm làm giảm khả năng đọc nhanh & tính tường minh (Readability Smells)
- **Backend**:
  - Thiếu `declare(strict_types=1);` không đồng nhất (nhiều file như `ApiResponseTrait.php`, `bootstrap/app.php`, `routes/api.php`, `routes/api_v1.php`, `ForceJsonResponse.php`, `AuthFlowTest.php` chưa có); chưa sử dụng typed class constants của PHP 8.3+.
  - JSON response envelope `{ success, message, data, errors }` bị lặp thủ công ở 4 nơi (`ApiResponseTrait`, `DomainException`, `bootstrap/app.php`, `routes/api.php`).
  - `bootstrap/app.php` chứa 6 arrow-function có ternary nén gọn và closure `$respond`, khó đọc nhanh.
  - `AuthController` lồng 2–3 lời gọi hàm trên cùng một dòng (`new UserResource($action->execute($request->toDto()))`) thay vì tách từng bước rõ ràng.
  - `LoginWithGoogleAction` dùng chuỗi toán tử `??` nối các hàm có side-effect ghi DB và dispatch event (`linkExistingAccount`, `createAccount`).
  - `GetAuthenticatedUserAction` và `RefreshTokenAction` dùng cú pháp tắt `?? throw ...`; `RefreshTokenAction` dùng `! $token->isValid()` để suy luận "hết hạn" thay vì method tường minh `isExpired()`.
  - `AuthException` dùng property mutable `$clearsRefreshCookie` + fluent setter `clearingCookie()` thay vì immutable constructor.
  - `UserResource` truy cập dynamic property `$this->id` thay vì khai báo constructor typed `User $resource` và `$this->resource->id` đồng nhất với `AuthSessionResource`.
  - `Services/GoogleIdTokenVerifier.php` nằm trong thư mục `Services/` gây mâu thuẫn với rule *"NO Service classes"*.
  - `RefreshTokenCookie` lặp cấu hình `cookie(...)` giữa `make()` và `forget()`, kèm magic numbers (`60 * 24`, `30`); `IssueAuthSessionAction` có magic number `64`, `30`; `GoogleIdTokenVerifier` có magic number `10`; `RefreshTokenRequest` đọc cookie lặp lại 3 lần.
- **Frontend**:
  - Trùng lặp logic Google Sign-In + toast + CSS `.auth-footer` giữa `LoginView.vue` và `RegisterView.vue`.
  - Lặp cấu trúc `<div class="field"><label>...<Message>` 6 lần và lặp regex kiểm tra email giữa `LoginForm.vue` và `RegisterForm.vue`.
  - Lặp cấu hình `toast.add({ severity, summary, detail, life })` với magic numbers `2500 / 3000 / 4000` ở 3 view.
  - Chuỗi route name (`'auth.login'`, `'auth.register'`, `'dashboard.home'`) hardcode rải rác ở 7 file.
  - `httpClient.ts` có điều kiện `if` 5 nhánh nối `||` và cờ `_retry` viết tắt không tường minh.
  - `authApi.ts` dùng `const { data } = ...; return data.data` dễ gây nhầm lẫn khi đọc; `ApiResponse<T>` thiếu trường `meta?` so với contract BE.
  - `features/dashboard` thiếu `routes.ts` và `index.ts` (không đối xứng với `features/auth`).
  - `eslint.config.ts` chỉ bật `pluginVue.configs['flat/essential']` (mức tối thiểu), thiếu các rule ép kiểu tường minh và chống viết tắt khó đọc.
- **AI Rules & Docs**:
  - `.antigravityrules`, `backend/AGENTS.md`, `backend/CLAUDE.md` hiện chỉ bao phủ Backend (chưa có bất kỳ rule nào cho Frontend và chưa có bộ chuẩn readability chung); chưa có `AGENTS.md` ở thư mục gốc và ở `frontend/`.

---

## 4. Bộ chuẩn Code Tường Minh & Dễ Đọc (Core Readability Standards)

Toàn bộ phần refactor và các file rule mới sẽ tuân thủ 10 chuẩn mực sau:

1. **Đọc từ trên xuống như văn xuôi (Linear Flow)**: Tách biểu thức lồng nhau sâu thành các biến trung gian có tên rõ nghĩa; mỗi dòng thực hiện một bước rõ ràng.
2. **Guard Clauses & Early Return**: Kiểm tra điều kiện lỗi/biên trước và `return` / `throw` sớm để giữ logic chính ở mức thụt lề nông (tối đa ≤ 2–3 cấp).
3. **Không giấu side-effect trong biểu thức**: Cấm ghi DB, gọi API, hoặc dispatch event bên trong `??`, ternary `?:`, hoặc short-circuit `&&` / `||`.
4. **Cấm ternary lồng nhau (No Nested Ternaries)**: Dùng `if/else`, PHP `match`, hoặc bảng ánh xạ (`Record` / associative array).
5. **Không magic numbers / magic strings**: Tách mọi hằng số có ý nghĩa ngữ cảnh (`REFRESH_TOKEN_BYTES`, `REQUEST_TIMEOUT_SECONDS`, `ROUTE_NAMES`, `MIN_PASSWORD_LENGTH`, `TOAST_LIFE_MS`, `AUTH_ENDPOINTS`).
6. **Đặt tên tự giải thích (Self-Documenting Naming)**:
   - Boolean / Predicate: `is*`, `has*`, `can*`, `should*`.
   - Function / Action: `VerbNoun` mô tả đúng tác vụ (`resolveOrCreateUser`, `shouldAttemptTokenRefresh`, `validateLoginPayload`).
   - Không viết tắt tối nghĩa (`$v`, `$e`, `res`, `err` → `$validated`, `$exception`, `response`, `error`).
7. **Kiểu dữ liệu tường minh tuyệt đối (Strict Explicit Types)**:
   - **PHP**: `declare(strict_types=1);` cho mọi file, typed class constants, đầy đủ type cho properties/params/return, constructor promotion, `final readonly class`, named arguments cho cờ boolean hoặc hàm nhiều tham số.
   - **TypeScript / Vue**: khai báo rõ return type cho named functions, composables và API methods; không dùng `any`; type-based `defineProps` & `defineEmits`; kiểm tra tường minh (`!== null`, `!== undefined`) thay vì truthy/falsy mơ hồ.
8. **Hàm ngắn, đơn trách nhiệm (Single Responsibility)**: Hàm điều phối đọc như mục lục (gọi các helper nhỏ có tên rõ ràng); điều kiện phức hợp (≥ 3 vế) tách thành hàm predicate riêng.
9. **Comment giải thích TẠI SAO (Why), không lặp lại CÁI GÌ (What)**: Code tự nói *cái gì*; chỉ comment ngắn gọn cho business invariant, lý do bảo mật (vd: chống open-redirect, chống user enumeration) hoặc ràng buộc hạ tầng.
10. **Tách dùng chung hợp lý, không over-engineer**: Chỉ tách helper/composable/component khi lặp ở ≥ 2 nơi hoặc có ranh giới trách nhiệm rõ ràng (`ApiResponse`, `FormField`, `useAppToast`, `useFormErrors`, `authValidation`). Không cài thêm package mới khi chưa hỏi xác nhận.

---

## 5. Kế hoạch triển khai chi tiết theo từng giai đoạn

### Phase 1: Thiết lập hệ thống Rules & Conventions (AI Rules + Automated Linters)

#### 5.1 AI Rules (Root + BE + FE, đồng bộ & gọn nhẹ)
- **[Tạo mới]** `AGENTS.md` (root): Tổng quan kiến trúc full-stack, 10 chuẩn code tường minh chung, bảng chỉ đường tới rules của `backend/`, `frontend/` và `docs/`.
- **[Cập nhật]** `.antigravityrules`: Đồng bộ rule tổng hợp gọn cho cả Backend & Frontend cùng chuẩn đọc code tường minh.
- **[Cập nhật]** `backend/AGENTS.md` & `backend/CLAUDE.md` (giữ đồng bộ): Giữ nguyên luật Modular Action-Based + JWT/Refresh Cookie, bổ sung chuẩn PHP 8.5 tường minh, làm rõ thư mục `Integrations/` cho adapter bên thứ ba (phân biệt với lệnh cấm "Service classes" cho business logic), bổ sung lệnh `composer lint`.
- **[Tạo mới]** `frontend/AGENTS.md` & `frontend/CLAUDE.md` (giữ đồng bộ): Kiến trúc Feature-based (`app / features / shared`), ranh giới trách nhiệm từng tầng (`View / Component / Composable / Store / Service / Util`), chuẩn Vue 3.5 + TypeScript tường minh, quy ước API `snake_case` vs TS `camelCase`, bộ lệnh quality gate.

#### 5.2 Tài liệu chuẩn cho lập trình viên (`docs/`)
- **[Tạo mới]** `docs/readability-standards.md`: Bộ hướng dẫn kèm ví dụ **Before / After** cho PHP và TypeScript/Vue.
- **[Cập nhật]** `docs/conventions.md`: Cập nhật template Controller 3 bước tuyến tính, guard clause thay `?? throw`, `ApiResponse`, `ApiExceptionRenderer`, và `Integrations/`.
- **[Tạo mới]** `docs/frontend-conventions.md`: Template chuẩn khi tạo mới một feature FE (`routes.ts`, `types.ts`, `services/`, `stores/`, `utils/`, `components/`, `views/`, `__tests__/`).

#### 5.3 Cấu hình công cụ kiểm tra tự động (không cài thêm package)
- **[Tạo mới]** `backend/pint.json`: Preset `laravel` bổ sung `declare_strict_types`, `ordered_imports`, `strict_comparison`, `explicit_string_variable`, `trailing_comma_in_multiline`, `single_quote`, `no_unused_imports`.
- **[Cập nhật]** `backend/composer.json`: Thêm scripts `"lint": "./vendor/bin/pint --test"` và `"format": "./vendor/bin/pint"`.
- **[Cập nhật]** `frontend/eslint.config.ts`:
  - Nâng `pluginVue.configs['flat/essential']` → `pluginVue.configs['flat/recommended']`.
  - Thêm các rule readability: `curly: ['error', 'all']`, `eqeqeq: ['error', 'always']`, `no-nested-ternary: 'error'`, `prefer-const: 'error'`, `object-shorthand: 'error'`, `no-console: 'warn'`, `vue/block-order`, `vue/component-api-style`, `vue/define-macros-order`, `vue/define-props-declaration`, `vue/define-emits-declaration`, `@typescript-eslint/explicit-function-return-type` (với `allowExpressions: true, allowTypedFunctionExpressions: true`).
  - *Lưu ý*: Không bật `vue/no-undef-components` vì PrimeVue đang dùng auto-import `PrimeVueResolver`.
- **[Cập nhật]** `frontend/package.json`: Thêm script `"lint:check"` (chạy oxlint + eslint ở chế độ kiểm tra không `--fix`) để phục vụ verify/CI.

---

### Phase 2: Refactor toàn bộ Backend (`backend/`)

#### 5.4 Hạ tầng HTTP & Exception dùng chung
- **[Tạo mới]** `backend/app/Support/Http/ApiResponse.php`: Nguồn duy nhất tạo JSON response contract (`success`, `created`, `error`, `validationError`, `unauthenticated`, `forbidden`, `notFound`).
- **[Tạo mới]** `backend/app/Support/Exceptions/ApiExceptionRenderer.php`: Gom toàn bộ cấu hình render exception cho `api/*` ra khỏi `bootstrap/app.php`, thay 6 ternary arrow-function bằng các helper tường minh.
- **[Refactor]** `backend/bootstrap/app.php`: Thêm `declare(strict_types=1);`, gọi `ApiExceptionRenderer::register($exceptions)`.
- **[Refactor]** `backend/app/Traits/ApiResponseTrait.php`: Thêm `declare(strict_types=1);`, ủy quyền toàn bộ cho `ApiResponse::*`, xóa các khoảng trắng căn lề thủ công gây lỗi Pint.
- **[Refactor]** `backend/app/Support/Exceptions/DomainException.php`: Sử dụng `ApiResponse::error(...)`.
- **[Refactor]** `backend/app/Support/Http/RefreshTokenCookie.php`: Typed constants (`NAME`, `PATH`, `MINUTES_PER_DAY`, `DEFAULT_TTL_DAYS`), tách `resolveLifetimeMinutes()` và `buildCookie(string $value, int $minutes)`.
- **[Refactor]** `backend/routes/api.php` & `backend/routes/api_v1.php`: Thêm `declare(strict_types=1);`, `/ping` sử dụng `ApiResponse::success(...)`.
- **[Refactor]** `backend/app/Http/Middleware/ForceJsonResponse.php`, `backend/app/Http/Controllers/Controller.php`, `backend/app/Providers/AppServiceProvider.php`, `backend/config/jwt.php`: Bổ sung `declare(strict_types=1);`, `final` (nơi phù hợp), đảm bảo pass Pint 100%.

#### 5.5 Delivery Layer (`backend/app/Http/`)
- **[Refactor]** `backend/app/Http/Controllers/Api/V1/Auth/AuthController.php`: Tách từng endpoint thành 3 bước tuyến tính rõ ràng (`$dto = ...`, `$result = $action->execute(...)`, `return ...`); làm rõ hàm `me()`.
- **[Refactor]** `backend/app/Http/Requests/Auth/{RegisterRequest,LoginRequest,GoogleLoginRequest,RefreshTokenRequest,LogoutRequest}.php`:
  - Khai báo các hằng số validation tường minh (`MIN_NAME_LENGTH`, `MAX_NAME_LENGTH`, `MIN_PASSWORD_LENGTH`).
  - Tách `extractRefreshTokenCookie()` ở `RefreshTokenRequest` & `LogoutRequest`, tránh gọi `$this->cookie(...)` lặp lại nhiều lần.
  - Đầy đủ PHPDoc return types cho `rules()` và `messages()`.
- **[Refactor]** `backend/app/Http/Resources/Auth/UserResource.php` & `AuthSessionResource.php`: Thêm constructor typed `User $resource` cho `UserResource` và truy cập `$this->resource->...` đồng nhất.

#### 5.6 Domain Auth Core (`backend/app/Domains/Auth/`)
- **[Di chuyển & Refactor]** `Services/GoogleIdTokenVerifier.php` → `Integrations/GoogleIdTokenVerifier.php` (xóa thư mục `Services/` rỗng):
  - Sửa lỗi bảo mật khi `GOOGLE_CLIENT_ID` rỗng/`null`.
  - Dùng hằng số `REQUEST_TIMEOUT_SECONDS = 10` và strict type checks thay cho truthy/falsy.
  - Tách các bước `fetchTokenPayload()`, `assertValidAudience()`, `extractProfile()`.
- **[Refactor]** `Exceptions/AuthException.php`: Constructor bất biến (`private readonly bool $clearsRefreshCookie = false`), loại bỏ mutator `clearingCookie()`, dùng named arguments trong mọi factory method, sắp xếp imports chuẩn Pint.
- **[Refactor]** `Models/RefreshToken.php`: Bổ sung `isExpired(): bool` và `markRevoked(): void`, typed constant `UPDATED_AT`.
- **[Refactor]** `Models/User.php`: Bổ sung PHPDoc `@property` để đọc code & IDE autocomplete tường minh.
- **[Refactor]** `Repositories/RefreshTokenRepositoryInterface.php` & `RefreshTokenRepository.php`: Bổ sung `findByHashWithUserForUpdate(string $hashedToken): ?RefreshToken` (eager-load `user` + `lockForUpdate()`).
- **[Refactor]** `Actions/GetAuthenticatedUserAction.php`: Thay `?? throw` bằng guard clause `if ($user === null)`.
- **[Refactor]** `Actions/IssueAuthSessionAction.php`: Typed constants `REFRESH_TOKEN_BYTES = 64`, `DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30`, tách `generateRawToken()` & `resolveExpiresAt()`.
- **[Refactor]** `Actions/LoginUserAction.php`: Kiểm tra tường minh `$user === null || $user->password === null` (tài khoản Google-only) trước `Hash::check`.
- **[Refactor]** `Actions/LoginWithGoogleAction.php`: Thay chuỗi `??` có side-effect bằng `resolveOrCreateUser(GoogleProfileDTO $profile)` dùng early return tường minh; truyền `GoogleProfileDTO` vào `createGoogleUser()`; reload `$user->fresh()` trước khi dispatch `UserRegistered`.
- **[Refactor]** `Actions/LogoutUserAction.php`: Tách `invalidateCurrentAccessToken()` (kiểm tra `$token !== null` trước khi invalidate) và `revokeRefreshToken()`.
- **[Refactor]** `Actions/RefreshTokenAction.php`: Bọc trong `DB::transaction()`, dùng `findByHashWithUserForUpdate()`, các guard clause đọc như tiếng Anh (`=== null`, `isRevoked()`, `isExpired()`, `$user === null || ! $user->isActive()`), gọi `$refreshToken->markRevoked()`.
- **[Refactor]** `Actions/RegisterUserAction.php`: Gán tường minh `'is_active' => true`, reload `$user->fresh()` trước khi dispatch `UserRegistered`.
- **[Refactor]** `Mail/WelcomeMail.php`, `DTOs/*.php`, `Events/UserRegistered.php`, `Listeners/SendWelcomeEmail.php`: Chuẩn hóa tên biến (`$escapedUserName`, `$escapedAppName`), strict types và formatting.

#### 5.7 Backend Tests (`backend/tests/`)
- **[Refactor & Mở rộng]** `backend/tests/Feature/Auth/AuthFlowTest.php`:
  - Thêm `declare(strict_types=1);`, typed constant `PASSWORD`, tách helper test gọn gàng.
  - Bổ sung test cases cho: Google login (tạo tài khoản mới, liên kết tài khoản có sẵn cùng email, user bị khóa, token sai `aud`, thiếu `GOOGLE_CLIENT_ID`), refresh token hết hạn (`401` + xóa cookie), refresh của user bị khóa (`403`), và `/api/ping`.

---

### Phase 3: Refactor toàn bộ Frontend (`frontend/`)

#### 5.8 App & Router (`frontend/src/app/`)
- **[Tạo mới]** `frontend/src/app/router/routeNames.ts`: Định nghĩa `ROUTE_NAMES` (`AUTH_LOGIN`, `AUTH_REGISTER`, `DASHBOARD_HOME`) thay cho magic strings.
- **[Refactor]** `frontend/src/app/router/index.ts`, `guards.ts`, `main.ts`, `providers/primevue.ts`, `App.vue`:
  - Dùng `ROUTE_NAMES` và `dashboardRoutes`.
  - Tách `buildLoginRedirect()` trong `guards.ts` và `setupHttpAuthentication()` trong `main.ts`.
  - Chuẩn hóa thứ tự block SFC và comments.

#### 5.9 Shared Layer (`frontend/src/shared/`)
- **[Refactor]** `frontend/src/shared/types/api.ts`: Thêm `meta?: Record<string, unknown> | null` vào `ApiResponse<T>` và export `FieldErrorMap`.
- **[Tạo mới]** `frontend/src/shared/components/FormField.vue`: Component bọc `<label>` + `<slot>` + `<Message>` thống nhất cho mọi form.
- **[Tạo mới]** `frontend/src/shared/composables/useAppToast.ts`: Wrapper `useToast()` với hằng số thời gian (`SHORT_TOAST_LIFE_MS`, `DEFAULT_TOAST_LIFE_MS`, `ERROR_TOAST_LIFE_MS`) và các hàm `success / error / warn / info`.
- **[Tạo mới]** `frontend/src/shared/composables/useFormErrors.ts`: Quản lý lỗi local + `serverErrors` prop, tự động xóa cả lỗi server của từng field ngay khi người dùng chỉnh sửa field đó (sửa UX bug hiện tại).
- **[Tạo mới]** `frontend/src/shared/utils/redirect.ts`: `resolveSafeInternalRedirect(rawRedirect: unknown): string | null` (chống open-redirect `//`, kèm JSDoc giải thích lý do).
- **[Refactor]** `frontend/src/shared/services/httpClient.ts`: Đổi `_retry` → `hasRetriedAuthRefresh`, tách `shouldAttemptTokenRefresh()` và `refreshAccessTokenOnce()`, bổ sung helper `unwrapApiResponse<T>()`.
- **[Refactor]** `frontend/src/shared/utils/apiError.ts`: Phân biệt tường minh lỗi mạng (`!error.response`) với lỗi HTTP từ backend, tách hằng số thông báo rõ ràng.
- **[Refactor]** `frontend/src/shared/layouts/AuthLayout.vue`: Thêm `#footer` slot kèm CSS `.auth-footer` dùng chung.
- **[Refactor]** `frontend/src/shared/layouts/AdminLayout.vue`: Chuẩn hóa macro & kiểu.

#### 5.10 Auth Feature (`frontend/src/features/auth/`)
- **[Tạo mới]** `frontend/src/features/auth/utils/authValidation.ts`: Hàm thuần `validateLoginPayload()` và `validateRegisterPayload()` kèm hằng số đặt tên rõ (`EMAIL_PATTERN`, `MIN_NAME_LENGTH`, `MIN_PASSWORD_LENGTH`, `LETTER_PATTERN`, `DIGIT_PATTERN`).
- **[Tạo mới]** `frontend/src/features/auth/composables/useGoogleSignInFlow.ts`: Gom logic xử lý đăng nhập Google + toast + điều hướng dùng chung cho `LoginView` & `RegisterView`.
- **[Refactor]** `frontend/src/features/auth/types.ts`, `routes.ts`, `index.ts`: Chia sẻ type `GoogleButtonText`, dùng `ROUTE_NAMES`.
- **[Refactor]** `frontend/src/features/auth/services/authApi.ts`: Hằng số `AUTH_ENDPOINTS`, dùng `unwrapApiResponse()` (bỏ `data.data`).
- **[Refactor]** `frontend/src/features/auth/stores/authStore.ts`: Thêm `bootstrapPromise` chống gọi đồng thời `/auth/refresh` (sửa race condition), kiểm tra tường minh `!== null`, phân khu State / Getters / Internal Helpers / Actions rõ ràng.
- **[Refactor]** `frontend/src/features/auth/composables/useGoogleAuth.ts`: Hằng số kích thước nút (`DEFAULT_BUTTON_WIDTH_PX`, `MAX_BUTTON_WIDTH_PX`), dùng `container.replaceChildren()` thay `innerHTML = ''`, khai báo kiểu trả về tường minh `UseGoogleAuthReturn`.
- **[Refactor]** `frontend/src/features/auth/components/GoogleSignInButton.vue`: Thêm cờ `isMounted` chống race condition sau khi component unmount.
- **[Refactor]** `frontend/src/features/auth/components/LoginForm.vue` & `RegisterForm.vue`: Dùng `FormField.vue`, `useFormErrors`, `authValidation.ts`.
- **[Refactor]** `frontend/src/features/auth/views/LoginView.vue` & `RegisterView.vue`: Dùng `useAppToast()`, `useGoogleSignInFlow()`, `resolveSafeInternalRedirect()`, `ROUTE_NAMES`, và `AuthLayout #footer`.

#### 5.11 Dashboard Feature (`frontend/src/features/dashboard/`)
- **[Tạo mới]** `frontend/src/features/dashboard/routes.ts` & `index.ts` (đối xứng với `features/auth`).
- **[Refactor]** `frontend/src/features/dashboard/views/HomeView.vue`: Dùng `useAppToast()`, `ROUTE_NAMES`, sửa `handleLogout()` để luôn điều hướng về `auth.login` kể cả khi API logout gặp lỗi mạng.

#### 5.12 Frontend Tests (`frontend/src/**/__tests__/`)
- **[Sửa lỗi & Mở rộng]** `frontend/src/features/auth/stores/__tests__/authStore.spec.ts`: Sửa 6 lỗi `oxlint` (thêm generic type parameters cho `vi.fn<...>()`), bổ sung test cho `bootstrap()` khi gọi song song.
- **[Mở rộng]** `frontend/src/shared/utils/__tests__/apiError.spec.ts`: Bổ sung test trường hợp lỗi mạng (`!error.response`).
- **[Tạo mới]** `frontend/src/features/auth/utils/__tests__/authValidation.spec.ts`.
- **[Tạo mới]** `frontend/src/shared/utils/__tests__/redirect.spec.ts`.
- **[Tạo mới]** `frontend/src/shared/services/__tests__/httpClient.spec.ts`.

---

### Phase 4: Kế hoạch kiểm thử & nghiệm thu (Verification Plan)

Sau khi hoàn thành Phase 1–3, toàn bộ dự án sẽ được kiểm chứng bằng các lệnh sau:

- **Backend** (chạy qua Docker image `base-site-php:latest` hoặc `docker compose exec php`):
  - `docker run --rm -v "$(pwd)/backend:/var/www/html" -w /var/www/html base-site-php:latest php artisan test` → tất cả Feature & Unit tests PASS (0 failures).
  - `docker run --rm -v "$(pwd)/backend:/var/www/html" -w /var/www/html base-site-php:latest ./vendor/bin/pint --test` → PASS (0 style issues).
- **Frontend** (với Node.js 24 LTS):
  - `npm run type-check` → 0 lỗi TypeScript (`vue-tsc`).
  - `npm run lint:check` (và `npm run lint`) → 0 lỗi Oxlint, 0 lỗi/warning ESLint.
  - `npm run test:unit -- --run` → tất cả test files & test cases PASS.
  - `npm run build` → build production thành công, không có lỗi.
- **Kiểm tra hợp đồng FE ↔ BE & bảo toàn hành vi**:
  - Xác nhận không thay đổi bất kỳ URL endpoint, HTTP status code, cấu trúc JSON response, hay cơ chế HttpOnly refresh cookie rotation nào.
  - Xác nhận không cài thêm bất kỳ dependency mới nào.

---

## 6. Các điểm cần bạn xác nhận trước khi thực hiện

Trước khi bắt đầu sửa code theo kế hoạch trên, vui lòng xác nhận giúp 3 điểm sau:

1. **Ngôn ngữ cho comment kỹ thuật trong code**: Đề xuất dùng **Tiếng Anh** cho code và comment kỹ thuật ở cả FE/BE (đồng nhất toàn codebase), và giữ nguyên **Tiếng Việt** cho toàn bộ UI text hiển thị cho người dùng ở Frontend cũng như tài liệu hướng dẫn/README.
2. **Đổi thư mục `backend/app/Domains/Auth/Services/GoogleIdTokenVerifier.php` → `Integrations/GoogleIdTokenVerifier.php`**: Giải quyết mâu thuẫn với rule *"NO Service classes for business logic"* (hoặc giữ nguyên `Services/` và ghi chú rõ ngoại lệ dành cho external adapter).
3. **Rule ESLint `@typescript-eslint/explicit-function-return-type`**: Đề xuất bật với tùy chọn `allowExpressions: true` (bắt buộc khai báo kiểu trả về rõ ràng ở hàm có tên, nhưng không làm rườm rà các callback ngắn).
4. **Các thay đổi làm đổi hành vi (behavior change)** phát hiện thêm ở mục 7.2 — cần chốt từng mục *làm / không làm / để sau*:
   - (a) Thêm `throttle` cho `/auth/login`, `/auth/register`, `/auth/google` (phát sinh response `429` mới).
   - (b) Chặn user bị khóa ngay cả khi JWT còn hạn (`/auth/me` + mọi route `auth:api` trả `403`).
   - (c) Phát hiện tái sử dụng refresh token (token reuse detection → thu hồi toàn bộ phiên của user).
   - (d) Chuẩn hóa email về chữ thường trước khi lưu và trước khi tìm (lưu ý dữ liệu cũ đang có chữ hoa).
   - (e) Dọn refresh token hết hạn định kỳ (`Prunable` + scheduler). Hiện **chưa có service scheduler** trong `docker-compose`.
   - (f) Chống race giữa nhiều tab khi cùng gọi refresh (Web Locks API phía FE, hoặc grace window phía BE).
5. **Ngôn ngữ message lỗi từ BE**: BE trả message tiếng Anh (`Invalid credentials`, `Too Many Attempts.`) và FE đang hiển thị nguyên văn trong toast tiếng Việt. Chọn: (a) FE map theo `status` sang câu tiếng Việt, hay (b) BE trả tiếng Việt / dùng `lang/`.
6. **Static analysis cho PHP**: Pint chỉ format, không đo được độ phức tạp/kiểu. Có cài thêm `larastan/larastan` (dev) ở level 6–8 không? (Cần xác nhận vì là package mới.)
7. **Cách giữ đồng bộ rule file**: `backend/CLAUDE.md` và `backend/AGENTS.md` (và `.antigravityrules`) hiện trùng nội dung 100%. Đề xuất chỉ giữ một nguồn là `AGENTS.md`; `CLAUDE.md` chỉ chứa dòng `@AGENTS.md` (import), thay vì duy trì hai bản copy dễ lệch nhau.

---

## 7. Kết quả review kế hoạch & các hạng mục bổ sung

> Review ngày 2026-12-16, đối chiếu trực tiếp với source code hiện tại và chạy lại baseline. Mục này **bổ sung / điều chỉnh** các Phase 1–4 ở trên. Khi có mâu thuẫn, **mục 7 được ưu tiên**.

### 7.1 Xác nhận baseline & điều chỉnh các mục đã có trong plan

**Baseline (chạy lại ngày 2026-12-16)**: các con số ở mục 3.1 đều **đúng**: vitest 9/9 PASS, `vue-tsc` PASS, oxlint 6 lỗi `require-mock-type-parameters`, PHPUnit 12 tests / 35 assertions PASS, Pint FAIL 4 file.
- ⚠️ Máy dev mặc định dùng `node v14.21.3`, nên `npm run lint` / `vitest` crash (`Unexpected token '??='`) trước khi kịp chạy. → **[Tạo mới]** `frontend/.nvmrc` = `24.23.0` và ghi vào README + rule FE: *"luôn `nvm use` trước khi chạy lệnh FE"*.
- ⚠️ Script `npm run lint` dùng `--fix`, nên **tự sửa file** khi chạy. Plan đã thêm `lint:check`; Phase 4 phải dùng `lint:check` chứ không dùng `lint`.

**Điều chỉnh các mục kỹ thuật trong plan:**

| Mục | Vấn đề trong plan hiện tại | Điều chỉnh |
|---|---|---|
| 5.4 `ApiResponse` + `ApiResponseTrait` | Có 2 cách tạo response cho cùng một việc, trái với mục tiêu "một cách đọc duy nhất". | Chọn **một** API công khai: giữ `ApiResponse::*` (static, dùng được ở cả Controller, Exception, route closure) và **xóa** `ApiResponseTrait`. Nếu muốn giữ trait thì trait chỉ được là alias 1 dòng, và rule phải ghi rõ cách nào là chuẩn. |
| 5.4 `ApiResponse` (contract) | Hiện success **không có** key `errors` và chỉ có `meta` khi khác rỗng; error **không có** `meta`. Gộp lại dễ vô tình đổi shape. | Thêm test snapshot cho từng loại envelope (success / created / 422 / 401 / 403 / 404 / 405 / 429 / 500) **trước khi** refactor, để đảm bảo đúng "100% contract". |
| 5.4 `ApiExceptionRenderer` | Renderer `HttpException` hiện bỏ mất headers (`Retry-After` của `429`, `Allow` của `405`). | Truyền `$exception->getHeaders()` vào response. Có test cho `429` (throttle `/auth/refresh`). |
| 5.3 `pint.json` | `declare_strict_types` áp cho cả `config/`, `database/`, `routes/`: các lời gọi `env()` trả `null` vào hàm native (vd `explode`, `str_replace`) sẽ thành `TypeError` dưới strict mode. `strict_comparison` tự đổi `==` → `===` có thể đổi hành vi. | Chạy `pint` theo từng nhóm thư mục, sau mỗi nhóm chạy `php artisan config:cache && php artisan test`. Với `strict_comparison`: chạy `--test` để liệt kê, review tay từng chỗ rồi mới apply. |
| 5.6 `->fresh()` | `fresh()` trả `?User`, nên dưới `declare(strict_types=1)` + return type `User` có thể ném `TypeError`. | Dùng `$user->refresh()` (trả `$this`, non-null), hoặc chỉ đọc lại đúng cột cần thiết. |
| 5.6 `LoginUserAction` | Kiểm tra `$user === null` rồi return ngay khiến response nhanh hơn rõ rệt khi email không tồn tại, nên timing tiết lộ email đã đăng ký (user enumeration). | Khi user `null` hoặc `password === null`: vẫn chạy `Hash::check` với một hash giả (hằng `DUMMY_PASSWORD_HASH`) để thời gian phản hồi đồng đều. Comment *why* ngắn gọn. |
| 5.6 `RefreshTokenAction` | `DB::transaction` + `lockForUpdate()` đúng hướng, nhưng: (1) SQLite trong test **bỏ qua** `lockForUpdate`, nên không test được race; (2) nếu sau này làm reuse detection thì thao tác revoke-all sẽ bị rollback khi throw trong transaction. | (1) Ghi rõ trong test: race chỉ được verify thủ công trên MySQL (xem 7.6). (2) Tách bước "đánh dấu reuse" ra ngoài transaction, hoặc commit trước rồi mới throw. |
| 5.6 `GetAuthenticatedUserAction` | `me()` query lại user mà guard `auth:api` đã load sẵn (thừa 1 query). | Controller truyền thẳng `$request->user()` (đã là `User`), và Action chỉ còn kiểm tra nghiệp vụ (vd `isActive()` nếu chốt 6.4b). Hoặc bỏ Action nếu không còn logic nào. |
| 5.6 `LoginWithGoogleAction` | Plan chưa xử lý: (1) `linkExistingAccount` **ghi đè** `google_id` nếu user đó đã liên kết một Google ID khác; (2) `createAccount` gồm `create()` + `forceFill()->save()` = 2 lần ghi; (3) hai request Google đầu tiên chạy song song có thể vi phạm unique `email`, trả `500`. | (1) Chỉ link khi `google_id === null`, nếu khác thì throw `AuthException`. (2) Gộp vào 1 lần `forceCreate`/`forceFill` rồi `save`. (3) Bọc trong `DB::transaction` và bắt `UniqueConstraintViolationException` để đọc lại user. |
| 5.6 `final` classes + test | Mọi class `final`, nên Mockery **không mock được** `GoogleIdTokenVerifier`. | Các test Google ở 5.7 dùng `Http::fake([...tokeninfo* => ...])`, không mock class. |
| 5.6 Magic numbers TTL | Plan tạo `DEFAULT_REFRESH_TOKEN_TTL_DAYS = 30` trong code, trong khi `config/app.php` đã có default `30`, nên thành 2 nguồn sự thật. | Default **chỉ** đặt ở `config/`. Code đọc `config('app.refresh_token_ttl_days')` qua một hàm duy nhất (vd `RefreshTokenCookie::lifetimeMinutes()` dùng chung cho cookie và `IssueAuthSessionAction`). |
| 5.10 `authStore.bootstrapPromise` | Chỉ chống trùng giữa `bootstrap` với `bootstrap`. Race thật nằm ở chỗ **bootstrap đang refresh** trong khi **interceptor 401 cũng refresh**: hai request dùng cùng cookie, request sau gặp token đã bị rotate nên nhận `401` + bị xóa cookie, và user bị logout oan. | Single-flight đặt tại **một chỗ duy nhất**: `authStore.refresh()` giữ `refreshInFlight: Promise<string \| null> \| null`. Cả `bootstrap()` và interceptor đều gọi `refresh()`, và bỏ `refreshPromise` riêng trong `httpClient.ts`. Test: gọi `bootstrap()` + `refresh()` song song thì chỉ 1 lần `authApi.refresh`. |
| 5.10 `authStore.refresh()` | `catch {}` nuốt mọi lỗi, nên **lỗi mạng tạm thời** cũng `clearSession()` và user bị đá về login. | Chỉ `clearSession()` khi BE trả `401`/`403`. Lỗi mạng hoặc `5xx` thì giữ nguyên session và trả `null` cho request hiện tại. |
| 5.9 `resolveSafeInternalRedirect` | Plan chỉ chặn `//`. | Chặn thêm `/\` (trình duyệt hiểu như `//`) và ký tự điều khiển. Test cases: `//evil.com`, `/\evil.com`, `/%2F%2Fevil.com`, `javascript:`, `/dashboard?x=1` (hợp lệ). |
| 5.10 `useGoogleSignInFlow` | `RegisterView` hiện bỏ qua `?redirect=` khi login Google (không nhất quán với `LoginView`). | Composable dùng chung `resolveSafeInternalRedirect()` cho cả hai view. |
| 5.10 `authValidation.ts` | Regex FE `[A-Za-z]` khác rule BE `Password::letters()` (chấp nhận Unicode `\p{L}`). FE chưa kiểm `max` (name ≤ 100, email ≤ 255). | Dùng `/\p{L}/u`, thêm `MAX_NAME_LENGTH`, `MAX_EMAIL_LENGTH` (và `maxlength` trên input). Hằng số FE ghi comment *"mirror của `RegisterRequest`"*, vì BE vẫn là nguồn sự thật. |

### 7.2 Bug / rủi ro mới phát hiện (chưa có trong mục 3.2)

| # | Vị trí | Mô tả | Mức độ |
|---|---|---|---|
| 7 | `httpClient.ts` + `authStore.ts` | Race refresh giữa bootstrap và interceptor (chi tiết ở 7.1). Cùng cơ chế, **nhiều tab** mở đồng thời cũng gây logout oan (cần chốt 6.4f). | Cao |
| 8 | `authStore.refresh()` | Lỗi mạng bị coi như hết phiên (7.1). | Trung bình |
| 9 | `bootstrap/app.php` | Mất header `Retry-After` / `Allow` (7.1). | Thấp |
| 10 | `routes/api_v1.php` | `/auth/login`, `/auth/register`, `/auth/google` **không có throttle**, dễ bị brute-force / spam đăng ký (chốt 6.4a). | Cao |
| 11 | Toàn bộ route `auth:api` | User bị khóa vẫn dùng được JWT còn hạn (tối đa 15 phút). `/auth/me` không kiểm `isActive()` (chốt 6.4b). | Trung bình |
| 12 | `LoginWithGoogleAction` | Ghi đè `google_id` / 2 lần ghi / race unique email (7.1). | Trung bình |
| 13 | `LoginUserAction` | Timing tiết lộ email đã tồn tại (7.1). | Thấp |
| 14 | `RegisterUserAction` / `UserRepository` | Email không chuẩn hóa: `A@x.com` và `a@x.com`. MySQL (collation CI) coi là trùng còn SQLite trong test thì không, nên test và prod khác nhau (chốt 6.4d). | Trung bình |
| 15 | `refresh_tokens` | Mỗi lần login/refresh thêm 1 dòng và không bao giờ xóa, bảng phình vô hạn (chốt 6.4e). | Thấp (tăng dần) |
| 16 | `main.ts` `onUnauthorized` | Đá về login **không kèm** `?redirect=`, nên user mất trang đang mở. | Thấp |
| 17 | `GoogleSignInButton.vue` | Trạng thái `disabled` chỉ dùng `pointer-events: none`, nên vẫn Tab + Enter được vào nút Google. Thêm `inert` / `aria-disabled`. | Thấp |
| 18 | Rule files | `backend/AGENTS.md` mô tả *Mailpit* và *scheduler worker*, nhưng **không tồn tại** trong `docker-compose*.yml`: rule đang sai với thực tế. `GOOGLE_CLIENT_SECRET` và `GOOGLE_REDIRECT_URI` trong `.env.example` không được dùng (luồng ID token không cần). | Thấp |

### 7.3 Phạm vi còn thiếu để đạt "refactor **toàn bộ** FE/BE"

Plan hiện chỉ liệt kê code Auth. Cần ghi rõ các file còn lại là **refactor** hay **ngoài phạm vi**:
- **BE**: `database/migrations/*` (strict types, bỏ comment `Run the migrations.` vô nghĩa), `database/factories/UserFactory.php` (thêm state `inactive()`, `googleOnly()` cho test dễ đọc), `database/seeders/DatabaseSeeder.php`, `tests/TestCase.php`, `tests/{Feature,Unit}/ExampleTest.php` (**xóa**: test mẫu không có giá trị), `config/services.php` (bỏ key Google không dùng), `routes/web.php`, `routes/console.php`, `resources/views/welcome.blade.php` + `vite.config.js` + `package.json` của backend (BE là API-only nên cân nhắc xóa).
- **FE**: `src/app/App.vue`, `src/assets/styles/main.css`, `vite.config.ts`, `vitest.config.ts`, `env.d.ts` (khai báo kiểu `ImportMetaEnv` cho `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`), `README.md`.
- **Hạ tầng/Docs**: `README.md` gốc, `docker/`: ngoài phạm vi refactor code, chỉ cập nhật tài liệu nếu lệnh thay đổi.

### 7.4 Nội dung cụ thể cho Rules (bổ sung cho 5.1 và mục 4)

Mục 4 hiện là nguyên tắc định tính. Để người và AI áp dụng **giống nhau**, rule file cần thêm **ngưỡng đo được** và **checklist**:

**a) Ngưỡng định lượng** (vượt ngưỡng thì phải tách, hoặc ghi lý do trong PR):

| Chỉ số | PHP | TS / Vue |
|---|---|---|
| Độ dài hàm / method | ≤ 30 dòng | ≤ 30 dòng |
| Số tham số | ≤ 4 (nhiều hơn thì dùng DTO / object param) | ≤ 3 (nhiều hơn thì dùng object param) |
| Độ sâu lồng (if/for/try) | ≤ 2 | ≤ 2 |
| Số vế trong một điều kiện | ≤ 2, từ 3 vế trở lên tách thành predicate `is*/has*/should*` | như PHP |
| Độ dài file | Class ≤ 200 dòng | `.ts` ≤ 200 dòng; SFC ≤ 250 dòng (tính cả template + style) |
| Cyclomatic complexity | ≤ 8 (review tay, hoặc Larastan nếu chốt 6.6) | ≤ 8 (`complexity` rule) |

**b) Quy ước đặt tên file / thư mục** (bổ sung):
- BE: `XxxAction`, `XxxDTO`, `XxxRequest`, `XxxResource`, `XxxRepository(+Interface)`, `XxxException`, Event thì thì quá khứ, Listener thì mệnh lệnh; thư mục `Integrations/` cho adapter bên thứ ba.
- FE: Component / View / Layout dùng `PascalCase.vue` (View kết thúc bằng `View`, Layout bằng `Layout`); composable `useXxx.ts`; store `xxxStore.ts` export `useXxxStore`; service `xxxApi.ts` export object `xxxApi`; test `__tests__/<file>.spec.ts`; hằng số `SCREAMING_SNAKE_CASE`; type/interface `PascalCase` (không tiền tố `I`).
- Boolean: `is/has/can/should`; handler trong view: `handleXxx`; emit: động từ thì hiện tại (`submit`, `logout`).

**c) Quy ước bổ sung:**
- **Import order** (FE): vendor → `@/` alias → relative, mỗi nhóm cách nhau 1 dòng trống (khớp với code hiện tại). Dùng `import type` cho import chỉ chứa type.
- **Xử lý lỗi**: BE thì Action chỉ throw `DomainException` subclass, Controller không bao giờ try/catch. FE thì chỉ View bắt lỗi và hiển thị toast; Store/Service để lỗi nổi lên, **trừ** `refresh()` (có lý do ghi trong comment).
- **Comment**: tiếng Anh, chỉ giải thích *why*. Cấm comment lặp tên hàm và cấm docblock lặp lại type đã có.
- **Test**: mỗi Action có ít nhất 1 Feature test cho happy path và mỗi nhánh `throw`; mỗi util/composable thuần có unit test; bug fix phải kèm test tái hiện bug.
- **Commit**: không trộn refactor thuần (không đổi hành vi) với bug fix / behavior change trong cùng một commit.

**d) Checklist "Definition of Done"** đặt cuối mỗi rule file và dùng làm PR template:
`[ ] Lint/format pass` · `[ ] Type-check pass` · `[ ] Test pass + test mới cho logic mới` · `[ ] Không magic number/string` · `[ ] Không ternary lồng / side-effect trong biểu thức` · `[ ] Tên tự giải thích, không viết tắt` · `[ ] Không đổi API contract (hoặc đã ghi rõ trong PR)` · `[ ] Rule/docs được cập nhật nếu thêm pattern mới`.

**e) Tổ chức rule file** (thay cho 5.1, nếu chốt 6.7):
- `AGENTS.md` (root): ngắn, gồm stack, bảng chỉ đường, các ngưỡng ở 7.4a và checklist 7.4d.
- `backend/AGENTS.md`, `frontend/AGENTS.md`: rule riêng từng phía.
- `CLAUDE.md` ở mỗi cấp chỉ chứa `@AGENTS.md`. `.antigravityrules` rút gọn, trỏ tới `AGENTS.md`.
- Sửa thông tin sai thực tế (Mailpit / scheduler, xem 7.2 #18).

### 7.5 Bổ sung cấu hình lint tự động (cho 5.3)

- **ESLint/oxlint FE** (thêm vào danh sách ở 5.3; ưu tiên khai báo trong `.oxlintrc.json` nếu oxlint hỗ trợ để chạy nhanh, phần còn lại để ESLint):
  `max-depth: ['error', 2]`, `max-params: ['error', 3]`, `complexity: ['warn', 8]`, `max-lines-per-function: ['warn', { max: 30, skipBlankLines: true, skipComments: true }]` (tắt cho `**/__tests__/**`), `no-else-return`, `@typescript-eslint/no-explicit-any: 'error'`, `@typescript-eslint/consistent-type-imports: 'error'`, `vue/require-explicit-emits`, `vue/no-unused-properties`, `vue/no-unused-refs`, `vue/prefer-true-attribute-shorthand`.
  Không bật `@typescript-eslint/strict-boolean-expressions` ở giai đoạn này: rule cần type-aware lint (chậm) và quá nhiều false positive với template Vue. Thay vào đó, rule file yêu cầu so sánh tường minh.
- **Pint BE**: như 5.3, kèm cách chạy theo nhóm thư mục ở 7.1.
- **Format**: thêm script `format:check` (`prettier --check src/`) để CI không ghi file.

### 7.6 Chiến lược thực thi & nghiệm thu bổ sung (cho Phase 4)

**Thứ tự commit** (mỗi bước xanh toàn bộ test trước khi sang bước sau):
1. `chore`: `.nvmrc`, script `lint:check` / `format:check` / `composer lint`, `pint.json`, cấu hình ESLint. Fix lỗi lint baseline (6 oxlint + 4 Pint) **không đổi logic**.
2. `test`: thêm **test khóa hành vi hiện tại** (snapshot envelope 7.1, Google login bằng `Http::fake`, refresh expired/revoked/inactive, `/api/ping`). Test này phải PASS trên code **cũ**.
3. `refactor(be)`: Phase 2, chỉ thay đổi cấu trúc, test ở bước 2 giữ nguyên và vẫn PASS.
4. `refactor(fe)`: Phase 3, chỉ thay đổi cấu trúc.
5. `fix`: từng bug ở 3.2 và 7.2, **mỗi bug một commit** kèm test tái hiện.
6. `feat`: các behavior change đã chốt ở mục 6.4.
7. `docs`: rule files + `docs/*` (cập nhật **cuối cùng** để mô tả đúng code thật).

**Nghiệm thu bổ sung:**
- `php artisan route:list --json` trước và sau refactor phải **giống hệt nhau** (URL, method, middleware, name).
- Smoke test thủ công qua `docker compose up` với `JWT_TTL=1`: đăng ký → đăng nhập → chờ hết hạn access token → gọi `/auth/me` (auto refresh) → F5 (bootstrap) → logout; đăng nhập Google; **mở 2 tab cùng lúc** sau khi access token hết hạn.
- Race refresh phía BE: kiểm tra thủ công trên MySQL (hai `curl` song song cùng cookie): đúng 1 request `200`, request còn lại `401`.
- Đo lại sau refactor bằng `npx eslint . --rule 'complexity: [warn, 8]'` (FE). Không còn hàm nào vượt ngưỡng 7.4a mà không có lý do.
