# DoCongNghe Backend

API cho website bán đồ công nghệ có Ví trả sau và Mua trả góp (Node.js, Express, MySQL).

## Chức năng đã có (Sprint 1)
- US-01 Đăng ký: `POST /auth/register`
- US-09 Đăng nhập: `POST /auth/login`, `GET /auth/me` (cần token)
- US-02 Tìm kiếm sản phẩm: `GET /products`, `GET /products/:id`

## Yêu cầu môi trường
- Node.js 18 trở lên
- MySQL/MariaDB (XAMPP), đã import `DoCongNghe.sql`

## Cài đặt và chạy
1. `npm install`
2. Sao chép `.env.example` thành `.env`, sửa `DB_PASSWORD` nếu MySQL có mật khẩu (XAMPP mặc định để trống)
3. `npm run dev`
4. Mở http://localhost:3000/health, kết quả `{"status":"ok"}`

## Chạy test
`npm test`

## Quy ước làm việc
Nhánh `feature/<mã story>-<mô tả>`, commit `feat(auth): ... [US-01]`, mở Pull Request vào `main`.
