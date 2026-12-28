# Tiến độ

## G0. Dựng khung (28/12/2026): xong

| Việc                                                   | Trạng thái | Cách đã kiểm                                                                                   |
| ------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------- |
| G0.1 Repo, TypeScript strict, Biome, Vitest, kiểm biến | Xong       | Kiểm thử biến môi trường; bỏ `DATABASE_URL` thì `pnpm dev` và `pnpm worker` dừng, nói tên biến |
| G0.2 PostgreSQL 18, ba tài khoản                       | Xong       | Đăng nhập được bằng cả ba địa chỉ trong `.env`; `db:setup` chạy hai lần không lỗi              |
| G0.3 Luật phụ thuộc                                    | Xong       | Thêm file vi phạm, luật bắt được, đã xóa file                                                  |
| G0.4 Token, phông, khung chung                         | Xong       | Xem ở 360, 768, 1280px: không kéo ngang, dấu "ỗ, ữ, Ặ" đúng                                    |
| G0.5 `pnpm check`                                      | Xong       | Đạt                                                                                            |
| G0.6 README                                            | Xong       | Làm theo trên một bản clone mới                                                                |

Chưa làm, đúng kế hoạch: kiểm thử database bằng Testcontainers (G2), Playwright (G1), `app-host` và Rust (G2.4).

Chưa kiểm: máy khác, macOS, Linux; Safari và điện thoại thật.

## G1. Dựng giao diện mẫu với dữ liệu giả (28/12/2026): chờ duyệt (điểm DỪNG)

| Việc                                               | Trạng thái | Cách đã kiểm                                       |
| -------------------------------------------------- | ---------- | -------------------------------------------------- |
| G1.1 Component và `/dev/ui`                        | Xong       | Mở `/dev/ui`                                       |
| G1.2 Trang chủ, chợ, chi tiết, trình chơi          | Xong       | Ảnh so bản mẫu; luồng 1 và 6                       |
| G1.3 Blog, gửi nhu cầu, trang chữ, đăng nhập       | Xong       | Ảnh so bản mẫu; luồng 3, 4                         |
| G1.4 Khu của nhóm                                  | Xong       | Ảnh so bản mẫu; luồng 2                            |
| G1.5, G1.7 Công cụ AI, phòng thí nghiệm, tài khoản | Xong       | Ảnh so bản mẫu; luồng 5, 7                         |
| G1.6 Chụp so bản mẫu                               | Xong       | `pnpm shots`: 76 màn × 3 cỡ trong `docs/man-hinh/` |

Chưa kiểm: bàn phím ngoài bảy luồng; hộp chia sẻ, thanh định dạng bài viết, hộp quyết định báo cáo, xóa tài khoản; toàn màn hình; chạy khi tắt JavaScript; Safari và điện thoại thật; so bằng mắt mới xem một phần trong 228 ảnh.

Chưa làm: nút "Mở tab mới" cho game link ngoài (dữ liệu giả chưa có); giới hạn 1 phim mỗi tuần, đếm lượt (cần dữ liệu thật).

Mọi thứ người dùng gửi (bình luận, đánh giá, báo cáo, nhu cầu, mục, bài) chỉ giữ trong trình duyệt, tải lại là mất. AI là giả.

## Kế tiếp

Chờ người giao việc so với bản mẫu và duyệt. Sau đó G2: database và dữ liệu thật.
