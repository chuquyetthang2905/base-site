# Tiến độ dự án

Cập nhật lần cuối: 2026-12-21. Không còn việc dang dở: mọi thay đổi đã merge vào `main`.

## Mục tiêu

Build frontend và backend trên CI/CD (GitHub Actions), không build trên server. Server chỉ kéo image đã build sẵn về chạy, phía trước là nginx edge dùng chung. Giai đoạn hiện tại: tập trung phát triển và hoàn thiện đường build; HTTPS làm sau.

## Đã hoàn thành

### Môi trường và cấu hình
- Bổ sung các biến còn thiếu vào `.env.example` (gốc) và `backend/.env.example`; README cập nhật bước tạo `.env`.
- Thống nhất cổng: frontend 8080, backend 8000 (`APP_PORT`, `VITE_PORT`, `VITE_API_PROXY_TARGET`, `APP_URL`, `FRONTEND_URL`).
- `.env.example` mặc định dùng `docker-compose.yml` (dev); dòng `COMPOSE_FILE=docker-compose.prod.yml` để comment, bỏ comment khi deploy.
- Xóa các file PHP/Docker không được dùng và biến `RUN_MIGRATIONS` vô tác dụng.
- Xóa phần thừa của Laravel (Vite, `resources/`, `routes/web.php`, `package-lock.json` rỗng ở gốc).

### Tài liệu
- `docs/backend-architecture.md` và `docs/frontend-architecture.md`: công nghệ, cấu trúc, luồng xác thực.
- Xóa `docs/REFACTOR_PLAN.md` (đã thực hiện xong, nội dung lỗi thời).
- README có mục CI và quy trình làm việc với Git; `AGENTS.md` có thêm mục CI trong Definition of done.

### CI (`.github/workflows/ci.yml`)
- Job `frontend`: `npm ci`, lint, format, type-check, test, build.
- Job `backend`: `composer install`, Pint, PHPStan, test (cần `key:generate` và `jwt:secret` trên môi trường sạch).
- `concurrency` hủy lượt chạy cũ, cache Composer, nâng phiên bản action để hết cảnh báo Node 20.
- Ruleset `protect-main` trên GitHub: không push thẳng `main`, phải qua pull request, bắt buộc hai check `frontend` và `backend` xanh. Đã thử push thẳng và bị từ chối đúng như mong đợi.

### Đóng gói và build image
- Mỗi ứng dụng tự đóng gói trong thư mục của nó: `frontend/` và `backend/` đều có `Dockerfile`, `.dockerignore`, `nginx.conf` riêng. Thư mục `docker/` và `.dockerignore` ở gốc đã bỏ.
- `frontend/Dockerfile`: build 2 tầng (Node, rồi nginx), image khoảng 75 MB.
- `backend/Dockerfile`: 3 tầng `base`, `dev`, `prod`. Image `prod` (khoảng 268 MB) chứa sẵn code và `vendor/` (không có gói dev, không có Composer, không có `.env`). Compose hiện vẫn dùng `target: dev`.
- `backend/nginx.conf`: dùng `$document_root` thay `$realpath_root` để nginx chạy được mà không cần mount code.
- Workflow `.github/workflows/build-frontend.yml`: khi merge vào `main` và có thay đổi trong `frontend/`, build rồi đẩy `ghcr.io/chuquyetthang2905/base-site-frontend` (tag `latest` và tag theo commit). Đã kiểm tra kéo về và chạy được; image đang công khai.

- Routing production qua nginx edge (đã merge, pull request #9): `docker-compose.prod.yml` có service `frontend` dùng image từ GHCR trong mạng `edge`; `deploy/nginx.conf` chuyển `/api/` và `/up` vào backend, còn lại vào frontend. Đã dựng thử chuỗi edge, frontend, backend bằng container tạm và mọi route trả đúng.

## Còn lại

### Đường build và deploy
1. Workflow build image backend (target `prod`) và đẩy lên GHCR; cân nhắc để image riêng tư vì backend nhạy cảm hơn frontend.
2. Đổi `docker-compose.prod.yml` sang dùng image backend thay vì mount `./backend` và `target: dev`; queue dùng `queue:work` thay `queue:listen`.
3. Chuẩn bị server: kéo image, tạo `.env` thật (không nằm trong image), chạy `php artisan migrate --force`, trỏ domain, tạo mạng `edge`.
4. HTTPS Let's Encrypt (làm sau).

### Chất lượng
- Test backend còn mỏng (`tests/Unit` trống); frontend chưa có test component và view.
- PHP trong container chạy cấu hình mặc định (memory_limit 128M, upload tối đa 2M, múi giờ UTC); cần quyết định khi chuẩn bị production.
- Trong compose, thông tin DB (`DB_*`) được đọc từ `.env` ở gốc, không phải `backend/.env`; hai nơi phải khớp nhau.

## Cần nhớ khi làm việc

- Luôn làm trên nhánh riêng cho từng việc, mở pull request, chờ CI xanh rồi merge. Sau khi merge thì tạo nhánh mới, không commit thêm vào nhánh cũ.
- Kiểm tra `git branch --show-current` trước khi commit.
- Biến `VITE_GOOGLE_CLIENT_ID` được nhúng vào frontend lúc build: đặt trong GitHub Variables của repo (không phải Secrets).
- Stack dev chạy bằng `docker compose up -d --build`: API ở cổng 8000, frontend dev (`npm run dev`) ở cổng 8080.
