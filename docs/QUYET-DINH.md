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
- 28/12 G1: Lấy nguyên CSS, tranh, ảnh và cảnh 3D của bản mẫu (`styles/mau/`, `art/mau/`), chỉ đổi mã màu thành token. Không nạp preflight của Tailwind vì CSS bản mẫu dựa trên kiểu mặc định của trình duyệt. Chỗ thẻ HTML khác bản mẫu thì chỉnh ở `styles/dieu-chinh.css`.
- 28/12 G1: Tranh SVG tĩnh của mình chèn qua `art/static-svg.tsx`. Không bao giờ chèn HTML từ dữ liệu người dùng.
- 28/12 G1: Bộ lọc chợ là biểu mẫu GET và liên kết thật (không dùng `nuqs`), chạy được khi tắt JavaScript.
- 28/12 G1: Hộp thoại dùng thẻ `dialog` của trình duyệt thay Radix Dialog: giữ tiêu điểm, đóng bằng Esc sẵn, khớp CSS bản mẫu.
- 28/12 G1: `<Suspense>` không fallback bọc cả trang và `instant = false` ở layout gốc, để trang đọc cookie và địa chỉ trực tiếp mà vẫn trả HTML đủ cho người tắt JavaScript. Hệ quả: trang "không tìm thấy" trong luồng có thể trả mã 200; xử lý ở G2 khi có dữ liệu thật.
- 28/12 G1: Vai người xem được giả bằng cookie `piochio_dev_role`; `/dev/man-hinh`, `/dev/ui` và tham số `?tt=`, `?b=` chỉ có ngoài bản chạy thật.
- 28/12 G1: Trang soạn đề giữ đầu trang như soạn giáo án (bản mẫu bỏ đầu trang ở màn này, kế hoạch chỉ bỏ ở trình chơi).
- 28/12 G1: Khách mở soạn giáo án, soạn đề thấy biểu mẫu, bấm soạn mới mời đăng nhập (theo kế hoạch 4.5, khác bản mẫu).
- 28/12 G1: Nút "Zalo" trong hộp chia sẻ chép link rồi mở Zalo web, vì Zalo không có địa chỉ chia sẻ công khai.
- 28/12 G1: Ảnh so bản mẫu không đưa vào git (228 ảnh, sinh lại bằng `pnpm shots`).
- 28/12 G1: Kiểm bảy luồng bằng `scripts/thu-luong.ts` (`pnpm flows`), chưa dựng bộ Playwright đầy đủ.
- 28/12 G1: Sửa khác bản mẫu cho đạt trợ năng: chữ nhỏ trên bảng đen sáng hơn; thêm tiêu đề cấp 2 ẩn trước các lưới thẻ.
- 28/12 G1: Chợ chia 12 mục một trang theo kế hoạch (bản mẫu 9).

## Để ý ở giai đoạn sau

- G2.1: `quyen.sql` không cho `piochio_migrate` tạo schema mới, nên bảng theo dõi migration của Drizzle phải đặt ở `public`.
- G2: mục game dùng link ngoài cần nút "Mở tab mới" (dữ liệu giả chưa có mục nào như vậy).
- G2.1: nhãn "Bản thử" đã duyệt, nhưng biểu mẫu mục của nhóm trong bản mẫu chưa có ô nhập tên bộ môn chưa soát.
- G3, G4: mục gọi AI cần ô xác nhận đã nối máy chủ (kế hoạch 6.3); bản mẫu chưa có ô và câu chữ.
