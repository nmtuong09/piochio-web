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

Đầu trang hiện luôn coi người xem là khách và luôn hiện mục Công cụ AI, vì chưa có đăng nhập và dữ liệu. Các link trên menu và chân trang chưa có trang, bấm vào ra "Không tìm thấy trang này" (G1).

## Kế tiếp

G1: dựng lại giao diện mẫu với dữ liệu giả.
