# base-site

Tài liệu kiến trúc: [Backend](docs/backend-architecture.md) · [Frontend](docs/frontend-architecture.md)

## Yêu cầu

- Docker & Docker Compose (Backend)
- Node.js 24 LTS (Frontend)

## Hướng dẫn khởi tạo dự án (Setup)

Chạy lần lượt các lệnh sau tại thư mục gốc của dự án:

### 1. Tạo file môi trường `.env`

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

- `.env` (gốc): biến cho Docker Compose. **Khi chạy local, comment dòng `COMPOSE_FILE=docker-compose.prod.yml`** để dùng `docker-compose.yml`. Các biến khác: `USER_ID`/`GROUP_ID` (kết quả `id -u`/`id -g`), `APP_PORT` (mặc định `8000`), `DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD`/`DB_ROOT_PASSWORD`/`DB_PORT` (phải khớp `DB_*` trong `backend/.env`).
- `backend/.env`: kiểm tra `DB_*`, `APP_URL`, `FRONTEND_URL`, `GOOGLE_CLIENT_ID` (nếu dùng đăng nhập Google), `TRUSTED_PROXIES` và `SESSION_SECURE_COOKIE` (production). `APP_KEY` và `JWT_SECRET` được tạo ở bước 4.

### 2. Build và khởi chạy Docker containers

```bash
docker compose up -d --build
```

### 3. Cài đặt thư viện PHP (Composer)

```bash
docker compose exec php composer install
```

### 4. Tạo `APP_KEY` và `JWT_SECRET`

```bash
docker compose exec php php artisan key:generate
docker compose exec php php artisan jwt:secret
```

### 5. Chạy database migrations (và seed nếu cần)

```bash
# Chạy migrations
docker compose exec php php artisan migrate

# (Tùy chọn) Seed dữ liệu mẫu
docker compose exec php php artisan db:seed
```

### 6. Dọn cache và khởi động lại queue worker

```bash
docker compose exec php php artisan optimize:clear
docker compose restart queue
```

Sau khi hoàn tất, API mặc định chạy tại: `http://localhost:8000` (hoặc theo `APP_PORT` trong `.env` gốc).

---

## Các lệnh thường dùng

```bash
# Chạy test
docker compose exec php php artisan test

# Vào shell container PHP
docker compose exec php sh

# Reset toàn bộ DB và seed lại
docker compose exec php php artisan migrate:fresh --seed

# Xem log tất cả services
docker compose logs -f

# Dừng containers
docker compose down
```

---

## Frontend (Vue 3 + TypeScript + PrimeVue 4)

Chạy trong thư mục `frontend/`:

### 1. Tạo file môi trường `.env`

```bash
cd frontend
cp .env.example .env
```

Chỉnh các biến trong `frontend/.env` nếu cần:

- `VITE_PORT`: port dev server FE (mặc định `8080`).
- `VITE_API_PROXY_TARGET`: địa chỉ Backend API (mặc định `http://localhost:8000`).
- `VITE_API_BASE_URL`: prefix API (mặc định `/api/v1`).
- `VITE_GOOGLE_CLIENT_ID`: Google OAuth Client ID (phải khớp với `GOOGLE_CLIENT_ID` ở `backend/.env` nếu bật đăng nhập Google).

### 2. Cài đặt & chạy dev server

```bash
nvm use              # Node 24 theo .nvmrc
npm install
npm run dev
```

### 3. Các lệnh kiểm tra chất lượng

```bash
npm run type-check   # Kiểm tra TypeScript (vue-tsc)
npm run lint:check   # Oxlint + ESLint, không sửa file
npm run lint         # Oxlint + ESLint, tự sửa file
npm run format       # Prettier
npm run test:unit    # Chạy unit tests (Vitest)
npm run build        # Build production
```

## Lưu ý khi triển khai

- Chạy `php artisan migrate --force` (thêm cột `rotated_at`, chuyển email về chữ thường).
- Chạy service `scheduler` để dọn refresh token hết hạn hằng ngày.
- Sau reverse proxy, đặt `TRUSTED_PROXIES` trong `backend/.env`, nếu không mọi client bị tính chung một IP khi rate limit.
- FE cần chạy trên HTTPS (hoặc `localhost`) để khóa refresh giữa các tab (Web Locks) hoạt động.
- Quy tắc code: xem `AGENTS.md`.
