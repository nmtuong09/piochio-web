# Quyết định khi code

## Người giao việc đã duyệt (28/12/2026)

- Nhãn "Bản thử" làm theo bản giao diện mẫu. Thêm một cột ở `items` lưu tên bộ môn chưa soát (khác `schema.sql`, làm ở G2.1).
- Được lưu mã trình duyệt ngẫu nhiên `browser_id`; ghi vào trang Dữ liệu cá nhân (G5.1).
- Giới hạn tần suất cho khách đếm theo `browser_id`, không lưu IP. Chấp nhận việc xóa cookie là lách được.
- Game livestream chỉ nhận link, chưa nhận ZIP.
- Khách xem được biểu mẫu soạn giáo án, soạn đề; bấm soạn mới hỏi đăng nhập.
- Phòng thí nghiệm: bộ lọc chỉ hiện môn đã có bài; mở thẳng đường dẫn môn chưa có thì hiện lời báo.

## Tự quyết

- 28/12 G0: PostgreSQL trên máy dùng cổng 5434 (5432, 5433 đã có chương trình khác).
- 28/12 G0: TypeScript 6.0.3, không dùng 7.x: Next.js và `dependency-cruiser` cần API JavaScript của TypeScript.
- 28/12 G0: Các gói trong `packages/` xuất thẳng file `.ts`, không build riêng. Import tương đối ghi cả đuôi `.ts` để Node 24 chạy được `worker`.
- 28/12 G0: Một file `.env` ở gốc repo. `next.config.ts` nạp nó (cờ `--env-file` của Node không dùng được với `next dev`).
- 28/12 G0: Schema biến môi trường ở `packages/contracts/src/env.ts`; chỉ `apps/*/src/env.ts` và `scripts/` đọc `process.env`, Biome kiểm luật này.
- 28/12 G0: Biến bắt buộc: `DATABASE_URL`, `APP_ORIGIN`, `APPS_ORIGIN`, `AUTH_SECRET`, `PREVIEW_SECRET` (worker chỉ cần hai biến đầu). `DEV_LOGIN` mặc định tắt trong code, `.env.example` bật.
- 28/12 G0: `APPS_ORIGIN` phải khác tên máy với `APP_ORIGIN`, khác cổng chưa đủ.
- 28/12 G0: `CONTACT_EMAIL` ghi vào trang lúc build, để trang tĩnh và đọc được khi tắt JavaScript.
- 28/12 G0: Tailwind nạp bằng `@tailwindcss/turbopack` theo tài liệu Next.js 16.5. Bảng màu mặc định của Tailwind bị tắt, chỉ còn màu trong `tokens.css`.
- 28/12 G0: Không chép tài liệu nguồn vào `docs/` để khỏi lệch bản; đọc thẳng ở repo tài liệu.

## Để ý ở giai đoạn sau

- G2.1: `quyen.sql` không cho `piochio_migrate` tạo schema mới, nên bảng theo dõi migration của Drizzle phải đặt ở `public`.
