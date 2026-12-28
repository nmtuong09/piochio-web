# Piochio: trang web chính

Chợ ứng dụng, công cụ AI và blog cho giáo viên Việt Nam. Tiến độ ở [docs/TIEN-DO.md](docs/TIEN-DO.md), các điểm tự quyết ở [docs/QUYET-DINH.md](docs/QUYET-DINH.md). Tài liệu nghiệp vụ và thiết kế nằm ở repo tài liệu `piochio` (chỉ đọc).

Gọi AI từ ứng dụng trong khung: [docs/KET-NOI-AI.md](docs/KET-NOI-AI.md). Đưa lên máy chủ, sao lưu: [docs/TRIEN-KHAI.md](docs/TRIEN-KHAI.md). Thử trên điện thoại: [docs/THU-DIEN-THOAI.md](docs/THU-DIEN-THOAI.md).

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
pnpm db:migrate  # tạo bảng
pnpm db:seed     # nạp dữ liệu mẫu
pnpm apps:up     # dịch vụ app-host, cổng 4000 (lần đầu build Rust hơi lâu)
pnpm dev         # http://localhost:3000
pnpm worker      # cửa sổ khác: gửi email, việc định kỳ
```

Chỉ có khi chạy `pnpm dev`:

- <http://localhost:3000/dev/man-hinh>: 76 màn và trạng thái, bấm là mở đúng màn, đúng vai.
- <http://localhost:3000/dev/ui>: các thành phần dùng chung.

Chợ, trang chủ, phòng thí nghiệm, blog, nhu cầu, tài khoản và khu của nhóm đọc database. Báo cáo, bình luận, đánh giá và AI vẫn là dữ liệu giả.

Khi `DEV_LOGIN` bật, trang đăng nhập có nút "Đăng nhập thử bằng tài khoản mẫu" (thành viên nhóm) và "Đăng nhập thử vai giáo viên" (email `giao.vien.thu@example.com`). Khu của nhóm ở <http://localhost:3000/nhom>. Email không gửi đi mà ghi vào `.data/outbox`.

`app-host` phải mở ở `APPS_ORIGIN` (mặc định `http://127.0.0.1:4000`), khác tên máy với trang chính.

So với bản mẫu (cần repo tài liệu ở `../piochio`, và một lần `pnpm exec playwright install chromium`), khi `pnpm dev` đang chạy:

```sh
pnpm shots   # ảnh ghép trong docs/man-hinh/, không đưa vào git
pnpm flows   # đi bảy luồng ở 360px và 1280px bằng bàn phím
pnpm verify:g2  # đi các điều kiện nghiệm thu của G2
pnpm verify:g3  # của G3; tắt worker đang chạy trước, script tự bật
pnpm verify:g4  # của G4
pnpm verify:g5  # của G5
pnpm verify:g7  # của G7: tài khoản giáo viên
pnpm verify:g6  # trường hợp đặc biệt còn lại; tạm ẩn dữ liệu mẫu, đừng chạy cùng script khác
pnpm verify:g10 # của G10; cần `pnpm worker` đang chạy
pnpm verify:g9  # của G9; cần `pnpm worker` đang chạy và ba công tắc công cụ đang bật
```

Cổng 5434 đã có chương trình khác dùng thì đổi `DB_PORT` và cổng trong ba địa chỉ database ở `.env`, rồi chạy lại `pnpm db:up` và `pnpm db:setup`.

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
pnpm check   # kiểu, lint, luật phụ thuộc, màu lạc, kiểm thử, cargo test, build (cần Docker)
pnpm format  # tự sửa định dạng
```

## Dữ liệu mẫu

`pnpm db:seed` xóa mục, bài, nhu cầu, thành viên và giáo viên mẫu rồi nạp lại. Mọi tên bắt đầu bằng "[Mẫu]", email dùng `@example.com`. Chỉ chạy được với database trên máy.

## Thêm thành viên nhóm

```sh
pnpm member:add email@cua.ho "Tên hiển thị"
```

Email thành viên nằm trong database, không đưa vào git. Gỡ một người là xóa dòng của họ trong bảng `members`; người còn tên trong lịch trực (`duty_weeks`) thì xóa các dòng trực đó trước.

Phân công người trực báo cáo mỗi tuần (ngày là thứ Hai):

```sh
pnpm duty:set 2027-01-04 email@cua.ho
```

Đăng nhập Google cần `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong `.env`; đường dẫn trả về khai ở Google là `<APP_ORIGIN>/api/auth/callback/google`.

## Cấu trúc

| Thư mục                                | Việc                                               |
| -------------------------------------- | -------------------------------------------------- |
| `apps/web`                             | Trang và API (Next.js)                             |
| `apps/worker`                          | Việc chạy nền                                      |
| `packages/contracts`                   | Zod schema, kiểu dùng chung                        |
| `packages/core`                        | Quy tắc nghiệp vụ, không import thư viện ngoài Zod |
| `packages/adapters`                    | Database, kho file, email, AI                      |
| `services/app-host`                    | Dịch vụ Rust trả file game                         |
| `games`, `assets`, `packages/game-kit` | Game và model 3D (GA)                              |
| `scripts`                              | Lệnh cài đặt và kiểm tra                           |
