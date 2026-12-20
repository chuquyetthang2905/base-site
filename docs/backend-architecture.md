# Kiến trúc Backend

Tài liệu mô tả công nghệ, cấu trúc và luồng hoạt động của `backend/`. Phần frontend xem [frontend-architecture.md](frontend-architecture.md). Quy tắc viết code xem [conventions.md](conventions.md).

## 1. Công nghệ

| Nhóm | Công nghệ | Dùng để |
|---|---|---|
| Ngôn ngữ / framework | PHP 8.5, Laravel 13 | API thuần (không có view, không có route web) |
| Xác thực | `php-open-source-saver/jwt-auth` | Access token JWT sống ngắn (`JWT_TTL`, mặc định 15 phút) |
| Cơ sở dữ liệu | MySQL 8.4 | Dữ liệu chính (`users`, `refresh_tokens`) |
| Redis 7 | Cache, queue (`QUEUE_CONNECTION=redis`), session | Hàng đợi gửi mail, bộ đếm rate limit |
| Container | PHP-FPM + nginx + queue + scheduler | Xem mục 7 |
| Chất lượng code | Pint (format), Larastan/PHPStan (level 6), PHPUnit 12 | Chạy trong container `php` |

## 2. Cấu trúc thư mục

```
backend/
├── app/
│   ├── Domains/Auth/        # Toàn bộ nghiệp vụ của module Auth
│   │   ├── Actions/         # Mỗi use case một class, có một method execute()
│   │   ├── DTOs/            # Dữ liệu bất biến đi vào / ra Action
│   │   ├── Repositories/    # Interface + bản cài đặt truy cập DB
│   │   ├── Models/          # User, RefreshToken
│   │   ├── Events/ Listeners/ Mail/   # Gửi mail chào mừng qua queue
│   │   ├── Integrations/    # GoogleIdTokenVerifier (gọi dịch vụ ngoài)
│   │   └── Exceptions/      # AuthException (lỗi nghiệp vụ)
│   ├── Http/                # Lớp giao tiếp HTTP: Controllers, Requests, Resources, Middleware
│   ├── Support/             # Dùng chung: ApiResponse, DomainException, ApiExceptionRenderer, RefreshTokenCookie
│   └── Providers/           # AppServiceProvider (rate limit), DomainServiceProvider (binding + event)
├── routes/                  # api.php (/ping), api_v1.php (các route v1), console.php (lịch chạy)
├── lang/{en,vi}/            # Mọi message trả về cho client
├── database/                # migrations, factories, seeders
└── tests/Feature/           # Test luồng Auth và hợp đồng API
```

Mỗi module mới (ví dụ `Domains/Order`) lặp lại cùng cấu trúc, và đăng ký binding cùng event vào `DomainServiceProvider`.

## 3. Pattern chính

### 3.1. Controller mỏng: FormRequest → DTO → Action → Resource
Controller (`Http/Controllers/Api/V1/Auth/AuthController.php`) không chứa nghiệp vụ và không `try/catch`:

```
Request (validate) → toDto() → Action::execute(dto) → Resource → ApiResponse
```

- **FormRequest** kiểm tra dữ liệu đầu vào, rồi `toDto()` đổi sang DTO.
- **Action** chứa nghiệp vụ, mỗi class một việc (`LoginUserAction`, `RefreshTokenAction`...).
- **Repository** có interface. Binding nằm ở `DomainServiceProvider`, nên Action chỉ phụ thuộc vào interface.
- **Resource** quyết định field nào được trả ra.

### 3.2. Định dạng JSON thống nhất
Chỉ `Support/Http/ApiResponse.php` dựng response:

```jsonc
// Thành công
{ "success": true, "message": "...", "data": { ... }, "meta": { ... } }  // meta chỉ có khi cần
// Lỗi
{ "success": false, "message": "...", "data": null, "errors": { "email": ["..."] } }
```

### 3.3. Xử lý lỗi tập trung
- Lỗi nghiệp vụ ném `AuthException` (kế thừa `DomainException`). Class này tự `render()` ra JSON đúng envelope nên Controller không cần bắt lỗi.
- Lỗi của framework trên `api/*` (validate 422, chưa đăng nhập 401, 404, 405, 429, 500) được `ApiExceptionRenderer` đổi sang cùng envelope. Production không lộ chi tiết lỗi 500.
- Middleware `ForceJsonResponse` đảm bảo API không bao giờ trả HTML hay redirect.

### 3.4. Đa ngôn ngữ
`SetLocaleFromRequest` đọc header `Accept-Language` (hỗ trợ `en`, `vi`, mặc định `en`). Message lấy từ `lang/{en,vi}/api.php` qua `__('api....')`.

### 3.5. Rate limiting
Định nghĩa trong `AppServiceProvider`, mỗi limiter có bộ đếm riêng: `login` (5/phút theo email+IP, 20/phút theo IP), `register`, `google`, `refresh` (10/phút theo IP). Phía sau reverse proxy cần đặt `TRUSTED_PROXIES`, nếu không mọi client bị tính chung một IP.

## 4. API

Tất cả nằm dưới `/api/v1`. Ngoài ra có `GET /api/ping` (không có version, dùng cho giám sát) và `GET /up` (health check của Laravel).

| Method | Đường dẫn | Bảo vệ | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | throttle | Đăng ký, gửi mail chào mừng qua queue |
| POST | `/auth/login` | throttle | Đăng nhập email và mật khẩu |
| POST | `/auth/google` | throttle | Đăng nhập bằng Google ID token |
| POST | `/auth/refresh` | throttle | Đổi refresh token (từ cookie) lấy cặp token mới |
| POST | `/auth/logout` | `auth:api` | Vô hiệu hóa access token và refresh token |
| GET | `/auth/me` | `auth:api` + `active` | Thông tin người dùng hiện tại |

## 5. Luồng xác thực

### 5.1. Hai loại token
| | Access token | Refresh token |
|---|---|---|
| Dạng | JWT | Chuỗi ngẫu nhiên 128 ký tự hex |
| Sống | 15 phút | 30 ngày (`REFRESH_TOKEN_TTL_DAYS`) |
| Client giữ ở | Bộ nhớ JS (client gửi qua header `Authorization: Bearer`) | Cookie `HttpOnly`, `SameSite=Strict`, path `/api/v1/auth`, `Secure` ở production |
| Server lưu | Không (stateless) | Chỉ lưu **SHA-256 hash** trong bảng `refresh_tokens` |

Refresh token nằm trong cookie HttpOnly nên JavaScript không đọc được (chống XSS), và `SameSite=Strict` chống CSRF.

### 5.2. Đăng nhập (`LoginUserAction`)
1. Tìm user theo email, kiểm tra mật khẩu. Luôn thực hiện một lần `Hash::check` (kể cả khi email không tồn tại) để thời gian phản hồi không lộ email có tồn tại hay không.
2. Sai thông tin → 401 chung chung. Tài khoản bị khóa → 403.
3. `IssueAuthSessionAction` tạo refresh token ngẫu nhiên, lưu hash vào DB, ký JWT.
4. Controller trả access token trong body và refresh token trong cookie.

### 5.3. Làm mới phiên (`RefreshTokenAction`): xoay vòng token
Refresh token dùng **một lần**. Mỗi lần refresh sinh cặp mới và đánh dấu token cũ là `rotated_at`.

```
client gửi cookie ─► tìm token theo hash (khóa dòng, trong transaction)
   ├─ không có / đã thu hồi / hết hạn  → 401, xóa cookie
   ├─ đã từng được đổi (bị dùng lại)   → coi là bị đánh cắp: thu hồi TOÀN BỘ phiên của user
   └─ hợp lệ → đánh dấu đã đổi, cấp cặp token mới
```

Exception ném sau khi transaction commit, nếu không việc thu hồi sẽ bị rollback.

### 5.4. Đăng nhập Google (`LoginWithGoogleAction`)
`GoogleIdTokenVerifier` xác minh credential với Google. Sau đó: đã liên kết `google_id` → dùng; trùng email với tài khoản có sẵn → liên kết (từ chối nếu đã gắn Google khác); chưa có → tạo mới và bắn `UserRegistered`.

### 5.5. Đăng xuất (`LogoutUserAction`)
Vô hiệu hóa access token hiện tại (JWT blacklist) và thu hồi refresh token. Token hết hạn không chặn việc đăng xuất. Route này không qua middleware `active`, nên tài khoản bị khóa vẫn đăng xuất được.

### 5.6. Tài khoản bị khóa
Middleware `EnsureUserIsActive` chặn mọi route đã đăng nhập (trừ logout), để access token còn hạn không sống lâu hơn việc khóa tài khoản.

## 6. Tác vụ nền

- `UserRegistered` → `SendWelcomeEmail` (implements `ShouldQueue`) chạy trên **queue worker** qua Redis, không chạy trong request.
- `routes/console.php`: lệnh `model:prune` cho `RefreshToken` chạy hằng ngày để xóa token hết hạn. Việc này do service `scheduler` thực thi.
- `MAIL_MAILER=log` trong `.env.example`, nên mail chỉ được ghi vào log khi chưa cấu hình SMTP.

## 7. Hạ tầng Docker

`docker-compose.yml` (dev) gồm: `php` (PHP-FPM), `nginx` (cổng `APP_PORT`, mặc định 8000), `queue`, `scheduler`, `mysql`, `redis`. Các service php, queue và scheduler dùng chung một image và mount `./backend`.

- `docker/nginx/default.conf`: root là `backend/public`, đẩy URL về `index.php` rồi chuyển FastCGI sang `php:9000`, chặn file ẩn.
- `docker-compose.prod.yml`: không publish cổng. Nginx của backend tham gia mạng ngoài `edge`, để nginx reverse proxy trên máy chủ (`deploy/nginx.conf`) chuyển request vào.

## 8. Kiểm thử và chất lượng

```bash
docker compose exec php php artisan test
docker compose exec php vendor/bin/pint --test
docker compose exec php vendor/bin/phpstan analyse --memory-limit=512M
```

- `tests/Feature/Auth/`: luồng đăng ký, đăng nhập, refresh, logout, Google, bảo mật (rate limit, replay token).
- `tests/Feature/Support/ApiContractTest.php`: khóa định dạng JSON envelope.

## 9. Biến môi trường quan trọng

| Biến | Ý nghĩa |
|---|---|
| `APP_KEY`, `JWT_SECRET` | Sinh bằng `artisan key:generate`, `artisan jwt:secret`. Bắt buộc |
| `DB_*`, `REDIS_*` | Kết nối MySQL và Redis |
| `JWT_TTL`, `REFRESH_TOKEN_TTL_DAYS` | Thời hạn access (phút) và refresh (ngày) |
| `FRONTEND_URL` | Origin được phép trong CORS |
| `GOOGLE_CLIENT_ID` | Phải trùng `VITE_GOOGLE_CLIENT_ID` của frontend |
| `TRUSTED_PROXIES` | Dải IP của reverse proxy (production) |
| `SESSION_SECURE_COOKIE` | `true` khi chạy HTTPS |
