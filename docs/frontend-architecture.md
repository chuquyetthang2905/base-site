# Kiến trúc Frontend

Tài liệu mô tả công nghệ, cấu trúc và luồng hoạt động của `frontend/`. Phần backend xem [backend-architecture.md](backend-architecture.md). Quy tắc viết code xem [frontend-conventions.md](frontend-conventions.md).

## 1. Công nghệ

| Nhóm | Công nghệ | Dùng để |
|---|---|---|
| Framework | Vue 3.5 (`<script setup>`), TypeScript | Giao diện, kiểu dữ liệu tường minh |
| Build | Vite 8 | Dev server (có proxy `/api`), build production ra `dist/` |
| UI | PrimeVue 4 + theme Aura (preset tông zinc/Noir) | Component; `unplugin-vue-components` tự import |
| State | Pinia 4 | Store `auth` |
| Đa ngôn ngữ | vue-i18n 11 | Tiếng Việt (mặc định) và tiếng Anh |
| Router | Vue Router 5 | Định tuyến, route guard |
| HTTP | Axios | Một `httpClient` dùng chung, interceptor tự refresh token |
| Test | Vitest, Vue Test Utils, jsdom | Unit test |
| Chất lượng code | Oxlint + ESLint, Prettier, `vue-tsc` | Lint, format, type-check |

Yêu cầu Node `^22.18` hoặc `>=24.12` (xem `.nvmrc`).

## 2. Cấu trúc thư mục

```
frontend/src/
├── app/                  # Khởi động ứng dụng
│   ├── main.ts           # Tạo app, gắn Pinia, PrimeVue, router, nối httpClient với auth
│   ├── App.vue
│   ├── providers/primevue.ts   # Theme và các service của PrimeVue
│   └── router/           # createRouter + route guard
├── features/             # Mỗi tính năng là một module độc lập
│   ├── auth/             # components, composables, services, stores, views, routes, types
│   └── dashboard/        # trang chủ sau đăng nhập
├── shared/               # Dùng chung giữa các feature
│   ├── i18n/             # translate(), setLocale(), messages/{vi,en}.ts
│   ├── components/ composables/ layouts/ router/ services/ types/ utils/
└── assets/styles/main.css
```

**Quy ước phụ thuộc:**
- Mỗi feature chỉ lộ ra ngoài qua `index.ts` (ví dụ `features/auth/index.ts` export `authRoutes`, `useAuthStore` và các kiểu).
- `shared/` không import từ `features/`.
- `app/` là nơi duy nhất nối các phần lại với nhau.
- Alias `@` trỏ vào `src/`.

## 3. Pattern chính

### 3.1. Phân tầng trong một feature
```
View (trang) ─► Component (form, nút) ─► Composable (luồng UI) ─► Store (state) ─► Service (gọi API)
```
- **Service** (`authApi.ts`): chỉ gọi API và `unwrapApiResponse` để lấy `data`.
- **Store** (`authStore.ts`): giữ `user`, `accessToken`, `initialized`.
- **Composable**: gói luồng UI có state (đăng nhập Google, redirect sau đăng nhập).
- **View/Component**: hiển thị, nhận input, toast, hiển thị lỗi theo field.

### 3.2. Tách `httpClient` khỏi store
`shared/services/httpClient.ts` không import store hay router. Thay vào đó `app/main.ts` gọi `configureHttpAuth({...})` truyền vào ba hàm: lấy access token, làm mới phiên, và xử lý khi hết phiên. Nhờ vậy tầng dùng chung không phụ thuộc vào feature.

### 3.3. Xử lý lỗi API
`parseApiError()` đổi mọi lỗi (mạng, 4xx, 5xx) sang `{ status, message, fieldErrors }`. `fieldErrors` lấy thông báo đầu tiên của mỗi field. `useFormErrors` trộn lỗi validate phía client và lỗi từ server để hiện dưới từng ô nhập (`FormField.vue`).

### 3.4. Văn bản và ngôn ngữ
Giao diện có tiếng Việt (mặc định) và tiếng Anh. Người dùng đổi bằng `LanguageSwitcher` trên `AuthLayout` và `AdminLayout`; lựa chọn lưu ở `localStorage` (key `locale`).

- `translate(key, params)` là cách duy nhất để lấy text. Key sai hoặc thiếu bản dịch tiếng Anh sẽ lỗi khi type-check.
- `setLocale()` đổi text, `<html lang>` và lưu lựa chọn. Text có sẵn của PrimeVue và nút Google cũng đổi theo.
- Validator trả về key thay vì câu chữ, nên lỗi đang hiển thị được dịch lại ngay. Lỗi do backend trả về giữ ngôn ngữ lúc gửi request.
- Mỗi request gửi `Accept-Language` theo ngôn ngữ đang chọn.

## 4. Luồng hoạt động

### 4.1. Khởi động ứng dụng (`app/main.ts`)
`createApp` → `Pinia` → `PrimeVue` → `configureHttpAuth` → `router` → mount `#app`.

### 4.2. Route guard (`app/router/guards.ts`)
Trước mỗi lần chuyển trang:

```
await authStore.bootstrap()          // lần đầu: thử refresh bằng cookie để khôi phục phiên
├─ route có requiresAuth mà chưa đăng nhập → /login?redirect=<trang đang xin>
└─ route có guestOnly mà đã đăng nhập      → trang dashboard
```

Route chưa khai báo được chuyển về dashboard. Các route trong `features/*/routes.ts` được nạp lười (`() => import(...)`), nên mỗi trang là một chunk riêng.

### 4.3. Đăng nhập
1. `LoginView` → `authStore.login()` → `POST /auth/login`.
2. Server trả access token trong body và đặt cookie refresh token (HttpOnly).
3. Store giữ access token **trong bộ nhớ**, không lưu `localStorage`.
4. `usePostLoginRedirect` đưa người dùng về trang họ định vào (`?redirect=`) hoặc dashboard. `resolveSafeInternalRedirect` chỉ chấp nhận đường dẫn nội bộ, để chống open redirect.

**Google:** `useGoogleAuth` nạp script Google Identity Services, nhận `credential` rồi `authStore.loginWithGoogle()` gửi lên `POST /auth/google`.

### 4.4. Tự động làm mới token (`httpClient`)

```
request ──► gắn Authorization: Bearer <accessToken>
   │
   └─ nhận 401 ─► (chưa thử lại, không phải route public)
        ├─ authStore.refresh()  ← dùng chung một request cho mọi lời gọi cùng lúc
        │     ├─ thành công → gắn token mới, gọi lại request ban đầu
        │     └─ thất bại   → hết phiên: clearSession + chuyển /login?redirect=...
```

Các endpoint public (login, register, google, refresh) đặt `skipAuthRefresh: true`, vì 401 ở đó là câu trả lời cuối cùng chứ không phải token hết hạn.

### 4.5. Vì sao refresh phải "single-flight" và có khóa liên tab
Refresh token chỉ dùng được **một lần**, và dùng lại sẽ khiến backend thu hồi mọi phiên (xem mục 5.3 của backend). Vì vậy:
- Trong một tab, `refresh()` giữ `refreshInFlight`, nên nhiều request cùng lỗi 401 chỉ gửi một lần refresh.
- Giữa các tab, `withCrossTabLock` dùng Web Locks API (`navigator.locks`) để hai tab không refresh cùng lúc. Cần HTTPS hoặc `localhost`; không có API này thì chạy thẳng.
- Chỉ 401 và 403 mới xóa phiên. Lỗi mạng hoặc 5xx giữ nguyên phiên để thử lại sau.
- Refresh có timeout 15 giây, để request treo không giữ khóa mãi.

### 4.6. Khôi phục phiên khi tải lại trang
Access token mất khi reload (vì nằm trong bộ nhớ). `bootstrap()` gọi refresh bằng cookie để lấy lại token và thông tin user, nên người dùng vẫn ở trạng thái đăng nhập.

## 5. Kết nối với backend

| Môi trường | Cách gọi API |
|---|---|
| Dev | Trình duyệt gọi `/api/v1/...` tới Vite (`VITE_PORT`, mặc định 8080), Vite proxy sang `VITE_API_PROXY_TARGET` (mặc định `http://localhost:8000`) |
| Production | Nginx phía trước phục vụ `dist/` ở `/` và chuyển `/api/` vào backend, nên FE và BE cùng origin |

`withCredentials: true` để trình duyệt gửi cookie refresh token. Cookie có `SameSite=Strict` và path `/api/v1/auth`, nên cần cùng site với frontend. Vì thế dev dùng proxy chứ không gọi chéo cổng.

## 6. Biến môi trường (`frontend/.env`)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_PORT` | 8080 | Cổng dev server |
| `VITE_API_BASE_URL` | `/api/v1` | Tiền tố URL API |
| `VITE_API_PROXY_TARGET` | `http://localhost:8000` | Backend mà dev server proxy tới |
| `VITE_GOOGLE_CLIENT_ID` | rỗng | Phải trùng `GOOGLE_CLIENT_ID` ở backend |

Biến `VITE_*` được nhúng vào bản build, nên phải đặt trước khi chạy `npm run build`.

## 7. Lệnh thường dùng

```bash
npm run dev          # dev server
npm run type-check   # vue-tsc
npm run lint:check   # Oxlint + ESLint, không sửa file
npm run lint         # tự sửa
npm run format       # Prettier
npm run test:unit    # Vitest
npm run build        # type-check rồi build ra dist/
```

## 8. Kiểm thử

Test nằm cạnh code trong thư mục `__tests__/`: `authStore.spec.ts` (luồng store), `authValidation.spec.ts`, `httpClient.spec.ts` (refresh tự động), `apiError.spec.ts`, `redirect.spec.ts`. Chưa có test cho component và view.
