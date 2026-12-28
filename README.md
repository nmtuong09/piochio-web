# Piochio: trang web chính

Chợ ứng dụng, công cụ AI và blog cho giáo viên Việt Nam. Tiến độ ở [docs/TIEN-DO.md](docs/TIEN-DO.md), các điểm tự quyết ở [docs/QUYET-DINH.md](docs/QUYET-DINH.md). Tài liệu nghiệp vụ và thiết kế nằm ở repo tài liệu `piochio` (chỉ đọc).

## Cần có sẵn

- Node 24 và pnpm 12 (`corepack enable` nếu chưa có pnpm)
- Docker đang chạy (Docker Desktop trên Windows, macOS)

Không cần cài PostgreSQL hay Rust trên máy.

## Cài và chạy

```sh
pnpm install
pnpm env:setup   # tạo .env từ .env.example, tự sinh mật khẩu và khóa
pnpm db:up       # PostgreSQL 18 trong Docker, cổng 5434
pnpm db:setup    # tạo ba tài khoản database
pnpm dev         # http://localhost:3000
```

Chỉ có khi chạy `pnpm dev`:

- <http://localhost:3000/dev/man-hinh>: 76 màn và trạng thái, bấm là mở đúng màn, đúng vai.
- <http://localhost:3000/dev/ui>: các thành phần dùng chung.

Đang dùng dữ liệu giả, chưa cần database để xem giao diện ngoài biến trong `.env`.

So với bản mẫu (cần repo tài liệu ở `../piochio`, và một lần `pnpm exec playwright install chromium`), khi `pnpm dev` đang chạy:

```sh
pnpm shots   # ảnh ghép trong docs/man-hinh/, không đưa vào git
pnpm flows   # đi bảy luồng ở 360px bằng bàn phím
```

Cổng 5434 đã có người dùng thì đổi `DB_PORT` và cổng trong ba địa chỉ database ở `.env`, rồi chạy lại `pnpm db:up` và `pnpm db:setup`.

Thiếu hoặc sai biến trong `.env` thì ứng dụng không khởi động và in ra tên biến.

## Chạy bản production trên máy

Đặt `DEV_LOGIN=false` trong `.env` (bật mà chạy bản production thì ứng dụng từ chối khởi động), rồi:

```sh
pnpm build
pnpm start
```

`CONTACT_EMAIL` được ghi vào trang lúc build, đổi thì build lại.

## Kiểm tra trước khi commit

```sh
pnpm check   # kiểu, lint, luật phụ thuộc, màu lạc, kiểm thử, build
pnpm format  # tự sửa định dạng
```

## Dữ liệu mẫu

Chưa có. Lệnh `pnpm db:seed` làm ở G2.1.

## Thêm thành viên nhóm

Chưa làm được: bảng `members` có từ G2.1, đăng nhập có từ G3.1. Khi đó mục này ghi lệnh thêm. Email thành viên không đưa vào git.

## Cấu trúc

| Thư mục                                | Việc                                               |
| -------------------------------------- | -------------------------------------------------- |
| `apps/web`                             | Trang và API (Next.js)                             |
| `apps/worker`                          | Việc chạy nền                                      |
| `packages/contracts`                   | Zod schema, kiểu dùng chung                        |
| `packages/core`                        | Quy tắc nghiệp vụ, không import thư viện ngoài Zod |
| `packages/adapters`                    | Database, kho file, email, AI                      |
| `services/app-host`                    | Dịch vụ Rust trả file game (G2.4)                  |
| `games`, `assets`, `packages/game-kit` | Game và model 3D (GA)                              |
| `scripts`                              | Lệnh cài đặt và kiểm tra                           |
