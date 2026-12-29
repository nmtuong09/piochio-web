# Đưa trang lên máy chủ, sao lưu, khôi phục

Viết ở G6, ngày 28/12/2026. **Chưa đưa lên đâu và chưa chạy thử trên máy chủ thật.** Riêng lệnh sao lưu và khôi phục database đã chạy thử trên máy, khôi phục ra một database trống cho cùng số dòng và cùng quyền.

## 1. Chưa mở cho giáo viên được

Bản hiện tại đủ để nhóm xem và thử trên máy chủ riêng. Trước khi mở rộng còn thiếu:

| Thiếu                               | Hệ quả nếu cứ đưa lên                                                                          | Ở giai đoạn           |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------- |
| Gửi email thật (SMTP)               | Email "người xem lại" và "Báo cho nhóm" chỉ ghi ra file trong `DATA_DIR/outbox`, không ai nhận | Chưa xếp              |
| Lưu file trên S3                    | `web`, `worker`, `app-host` phải ở cùng một máy, dùng chung một thư mục                        | Chưa xếp              |
| Hãng AI và bộ máy làm phim thật     | Giáo án, đề, phim đều là nội dung mẫu. Để `LESSON_PLANNER`, `EXAM_BUILDER`, `VIDEO_MAKER` tắt  | Việc giao riêng       |
| Trang điều khoản và dữ liệu cá nhân | Đang ghi "Bản nháp, chờ duyệt"                                                                 | Người giao việc duyệt |

## 2. Cần gì

- Một máy chủ Linux chạy liên tục (VPS), khoảng 2 CPU, 4 GB RAM, 40 GB đĩa. Đây là ước tính, chưa đo tải.
- Docker, Node 24, pnpm 12.
- Hai tên máy có HTTPS, ví dụ `piochio.example` cho trang và `apps.piochio-files.example` cho ứng dụng của tác giả. Hai tên **phải khác nhau**, nên dùng hẳn hai tên miền khác nhau cho chắc.
- Một ứng dụng OAuth của Google, địa chỉ trả về là `https://<tên trang>/api/auth/callback/google`.

Dịch vụ chỉ chạy trang tĩnh (Cloudflare Pages, Firebase Hosting và tương tự) không đủ: cần PostgreSQL, hai chương trình chạy liên tục và ổ đĩa giữ file.

```text
Người xem ── HTTPS ── reverse proxy ──┬── web      :3000  (Next.js)
                                      └── app-host :4000  (Rust, chỉ đọc file)
                       worker (không mở cổng)   PostgreSQL 18 (không mở ra ngoài)
                       thư mục DATA_DIR dùng chung
```

## 3. Lần đầu

### 3.1. Mã nguồn và biến môi trường

```sh
git clone <repo> piochio-web && cd piochio-web
pnpm install --frozen-lockfile
pnpm env:setup        # tạo .env, sinh mật khẩu và khóa mới cho máy này
```

Không chép `.env` của máy lập trình lên máy chủ. Sửa `.env`:

```sh
APP_ORIGIN=https://<tên trang>
APPS_ORIGIN=https://<tên chạy ứng dụng>
DEV_LOGIN=false                 # bật thì bản production không khởi động
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
CONTACT_EMAIL=<email thật>      # ghi vào trang lúc build
TEAM_EMAIL=<email thật>
DATA_DIR=.data
EMAIL_DRIVER=outbox
STORAGE_DRIVER=local
ANALYTICS_ID=                   # để trống tới khi kết luận chuyện xin đồng ý
```

Bốn công tắc công cụ AI để `false`.

### 3.2. Database

Cách dùng PostgreSQL trong `compose.yaml` (cổng chỉ mở cho chính máy đó):

```sh
pnpm db:up
pnpm db:setup      # tạo ba tài khoản database
pnpm db:migrate    # tạo bảng
```

**Không bao giờ chạy `pnpm db:seed` trên máy chủ.** Lệnh này xóa mục, bài, nhu cầu, thành viên, tài khoản rồi nạp dữ liệu mẫu.

Thêm thành viên nhóm, mỗi người một lần:

```sh
pnpm member:add email@cua.ho "Tên hiển thị"
```

Cho một thành viên xem khu Quản trị (danh sách tài khoản, tiền AI). Bỏ quyền thì thêm chữ `bo` ở cuối:

```sh
pnpm admin:set email@cua.ho
```

Phân công người trực báo cáo cho từng tuần (ngày là thứ Hai), nên làm trước vài tuần:

```sh
pnpm duty:set 2027-01-04 email@cua.ho
```

### 3.3. app-host

`compose.yaml` hiện viết cho máy lập trình: đọc file từ `./.data/files`, mở cổng 4000 cho riêng máy đó. Trên máy chủ dùng được như vậy, với reverse proxy đứng trước. Muốn chạy cả `web` và `worker` trong Docker thì theo mục 8.

```sh
mkdir -p .data/files   # tạo trước, để Docker không tạo thư mục này dưới quyền root
pnpm apps:up
```

Container chạy bằng người dùng số 10001 và chỉ cần **đọc** `.data/files`.

### 3.4. web và worker

```sh
pnpm build
pnpm start      # web, cổng 3000
pnpm worker     # chạy ở tiến trình riêng
```

Để hai chương trình này tự chạy lại sau khi máy khởi động, tạo hai dịch vụ systemd. Mẫu cho `web` (đổi đường dẫn và người dùng), `worker` tương tự với `ExecStart=/usr/bin/pnpm worker`:

```ini
[Unit]
Description=Piochio web
After=network.target docker.service

[Service]
User=piochio
WorkingDirectory=/opt/piochio-web
Environment=NODE_ENV=production
ExecStart=/usr/bin/pnpm start
Restart=always

[Install]
WantedBy=multi-user.target
```

### 3.5. Reverse proxy

Ví dụ với Caddy, tự xin chứng chỉ HTTPS. `web` nghe mọi địa chỉ ở cổng 3000, nên tường lửa chỉ mở 22, 80, 443.

```text
<tên trang> {
    reverse_proxy 127.0.0.1:3000
}
<tên chạy ứng dụng> {
    reverse_proxy 127.0.0.1:4000
}
```

Giữ nguyên header `Origin` (Caddy và nginx mặc định giữ). Không cho proxy lưu đệm trang HTML: ẩn một mục phải có tác dụng ngay.

### 3.6. Kiểm sau khi lên

1. Trang chủ, `/cho`, `/blog` mở được.
2. Một game mở và chơi được trong trang chi tiết (chứng tỏ `app-host` và hai tên máy đúng).
3. `/cho/khong-co-muc-nay` trả mã 404.
4. Đăng nhập Google bằng một email thành viên, vào `/nhom`. Đăng nhập bằng một email khác, đánh dấu đủ hai ô, vào `/tai-khoan` rồi thử xóa.
5. Đăng thử một mục rồi ẩn đi. Trong `.data/outbox` có email cho người xem lại (chứng tỏ worker chạy).

Máy chủ mới chưa có mục nào. Đưa game đầu tiên lên trước khi kiểm bước 2:

1. Trên máy lập trình hoặc máy chủ, chạy `pnpm game:build dua-thuyen`, được file `games/dua-thuyen/dist/dua-thuyen.html`.
2. Vào `/nhom/muc/moi`, chọn nhóm Game, tải file đó lên, điền các ô bắt buộc rồi đăng.
3. Đặt tên là "Đua thuyền hằng đẳng thức" thì trang có địa chỉ `/cho/dua-thuyen-hang-dang-thuc`, và khối "Thử một câu nhé!" ở trang chủ hiện link "Chơi tiếp cả bài". Tên khác vẫn dùng được, chỉ là khối đó không có link.

### 3.7. Công cụ AI

Chỉ làm khi đã nối hãng AI thật và quyết định bật công cụ (xem [TRUOC-KHI-MO-TRANG.md](TRUOC-KHI-MO-TRANG.md) mục 5). Biểu mẫu ở `/nhom` không tạo được mục công cụ, nên tạo bằng lệnh:

```sh
pnpm tool:add      # bốn mục Nháp, chạy lại không tạo trùng
```

Bật công tắc của công cụ trong `.env`, khởi động lại `web` và `worker`, rồi vào `/nhom/muc` thêm ảnh, chọn người xem lại và đăng từng mục.

## 4. Cập nhật bản mới

```sh
# sao lưu trước (mục 5)
git pull
pnpm install --frozen-lockfile
pnpm db:migrate
pnpm build
pnpm apps:up
sudo systemctl restart piochio-web piochio-worker
```

## 5. Sao lưu

Cần giữ ba thứ: database, thư mục `.data/files`, file `.env`. Sao lưu database **trước**, file **sau**, để mọi file database nhắc tới đều có trong bản sao.

```sh
cd /opt/piochio-web
d=/var/backups/piochio/$(date +%F)
mkdir -p "$d"
docker compose exec -T db pg_dump -U postgres -Fc piochio > "$d/db.dump"
tar -czf "$d/files.tar.gz" -C .data files
```

Chạy mỗi ngày bằng cron, chép bản sao sang một nơi khác máy chủ. Bản sao chứa email thành viên và email người gửi nhu cầu: giữ ở nơi chỉ người có trách nhiệm đọc được. `.env` cất riêng, không để chung với bản sao dữ liệu, không đưa vào git.

**Xóa bản sao cũ hơn 30 ngày, ở cả máy chủ lẫn nơi chép sang.** Trang Dữ liệu cá nhân hứa với thầy cô như vậy. Thêm vào cuối việc chạy mỗi ngày:

```sh
find /var/backups/piochio -mindepth 1 -maxdepth 1 -type d -mtime +29 -exec rm -rf {} +
```

Nơi chép sang phải tự đặt hạn xóa tương tự. Đổi lại, dữ liệu hỏng mà quá 30 ngày mới biết thì không còn bản cũ để lấy lại.

## 6. Khôi phục

Trên máy mới, làm mục 3.1 (dùng lại `.env` đã cất), rồi:

```sh
pnpm db:up
pnpm db:setup                     # tạo ba tài khoản database trước
docker compose exec -T db dropdb -U postgres piochio
docker compose exec -T db createdb -U postgres -T template0 piochio
docker compose exec -T db pg_restore -U postgres -d piochio --exit-on-error < db.dump
mkdir -p .data
tar -xzf files.tar.gz -C .data
```

`dropdb` xóa database đang có. Chỉ chạy trên máy mới, hoặc khi đã chắc bản đang chạy bỏ đi được.

**Xóa lại các tài khoản đã xóa sau lúc sao lưu**, làm trước khi mở trang: bản sao cũ mang chúng trở lại. Mỗi lần có người xóa tài khoản, `web` ghi vào log một dòng `[xoa-tai-khoan] <mã tài khoản>`. Lấy các mã từ ngày sao lưu tới lúc hỏng:

```sh
journalctl -u piochio-web --since "<ngày sao lưu>" | grep xoa-tai-khoan
```

Rồi chạy cho từng mã:

```sh
docker compose exec -T db psql -U postgres -d piochio -v ma="<mã tài khoản>" <<'SQL'
begin;
delete from video_jobs where user_id = :'ma';
delete from users where id = :'ma';
commit;
SQL
```

File phim của các tài khoản đó được worker dọn sau tối đa 7 ngày. Log nằm trên chính máy chủ: máy hỏng hẳn mà log chưa chép ra ngoài thì không biết được ai đã xóa từ lần sao lưu cuối. Vì vậy chép cả log `web` cùng bản sao mỗi ngày, và giữ log cũng tối đa 30 ngày. Email xin xóa dữ liệu nhận được sau ngày sao lưu cũng phải làm lại.

Sau đó làm tiếp từ mục 3.3 và kiểm theo mục 3.6. Nên diễn tập khôi phục một lần trước khi mở trang.

## 8. Chạy bản riêng bằng Docker (đã chạy thử trên máy của nhóm)

Cách này thay mục 3.3 và 3.4: `web`, `worker`, `app-host` và database đều nằm trong Docker, tự bật lại khi chương trình hỏng hoặc Docker khởi động lại. Dùng được trên Windows và Linux. Luôn làm ở **thư mục riêng**, không làm trong thư mục lập trình.

```sh
git clone <repo> piochio-chay && cd piochio-chay
pnpm install --frozen-lockfile
pnpm env:setup
mkdir -p .data/files .data/outbox
```

Thêm vào đầu `.env` (tên dự án riêng giữ cho container và dữ liệu không lẫn với bản lập trình):

```sh
COMPOSE_PROJECT_NAME=piochio-live
COMPOSE_PATH_SEPARATOR=:
COMPOSE_FILE=compose.yaml:compose.may-chu.yaml
WEB_PORT=3200
APPS_PORT=4200
```

Sửa trong `.env`: `DB_PORT=5435` và cổng trong ba địa chỉ database, `APP_ORIGIN`, `APPS_ORIGIN`, `DEV_LOGIN=false`, email liên hệ, khóa Google. Rồi:

```sh
docker compose config | head -1     # phải ra "name: piochio-live" rồi mới chạy tiếp
pnpm db:up && pnpm db:setup && pnpm db:migrate
docker compose up -d --build
```

- Mặc định chỉ email trong `members` đăng nhập và xem được trang (`MEMBERS_ONLY`). Danh sách người dùng thử trên Google không chặn được người ngoài, vì trang chỉ xin tên và email. Mở cho giáo viên thật thì đặt `MEMBERS_ONLY=false`. Khi bật, người chưa đăng nhập chỉ mở được trang đăng nhập, Điều khoản và Dữ liệu cá nhân. `app-host` không xét đăng nhập: ai có đúng địa chỉ của một file game đã đăng thì vẫn mở được file đó.
- Các cổng chỉ mở cho chính máy đó. Muốn người ngoài vào được thì đặt HTTPS hoặc tunnel phía trước.
- Trên Linux, `web` và `worker` chạy bằng người dùng số 1000: `.data` phải cho người dùng đó ghi.
- Đổi `.env` thì chạy lại `docker compose up -d`; đổi `CONTACT_EMAIL` hoặc `ANALYTICS_ID` thì thêm `--build`.
- Cập nhật: sao lưu, `git pull`, `pnpm install --frozen-lockfile`, `pnpm db:migrate`, `docker compose up -d --build`.
- Sao lưu: container `sao-luu` chạy sẵn, mỗi ngày một bản vào `.data/sao-luu/<ngày>`, tự xóa bản quá 30 ngày. Xem `docker compose logs sao-luu`. Chạy ngay một lần: `docker compose run --rm sao-luu sh /sao-luu.sh mot-lan`. Bản sao nằm cùng máy, nên chép thêm ra ổ khác hoặc máy khác (chỗ chép tới cũng xóa sau 30 ngày).
- Khôi phục: `docker compose exec -T db pg_restore -U postgres --clean --if-exists -d piochio < .data/sao-luu/<ngày>/db.dump`, giải nén `files.tar.gz` vào `.data/files`, rồi làm bước xóa lại tài khoản ở mục 6.
- Sao lưu hằng ngày không gồm `.data/files/sgk` (sách giáo khoa của NXB Giáo dục, mục Nháp trong Học liệu). Mất thư mục này thì tải lại từ taphuan.nxbgd.vn.
- Gửi email thật: điền `EMAIL_DRIVER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` trong `.env`, chạy `docker compose up -d`, rồi thử bằng `pnpm email:thu <địa chỉ>`.
- Xem log: `docker compose logs web`. Mỗi container giữ tối đa 30 MB log và mất log khi tạo lại, nên chép log ra ngoài trước khi cập nhật (mục 6 cần các dòng `xoa-tai-khoan`).
- Trên Windows, Docker Desktop phải bật "Start Docker Desktop when you sign in", và phải có người đăng nhập Windows sau khi máy khởi động.
- Không chạy `docker compose down -v`: lệnh này xóa database.

**Đưa ra mạng bằng Cloudflare Tunnel** (không cần mở cổng trên router). Tên miền phải nằm trong Cloudflare. Máy có tunnel khác thì `--config` trỏ tới một file riêng để lệnh không đọc nhầm cấu hình cũ:

```sh
cloudflared tunnel login                 # chọn tên miền, làm một lần
mkdir -p .tunnel && echo "{}" > .tunnel/rong.yml
cloudflared --config .tunnel/rong.yml tunnel create --credentials-file .tunnel/piochio.json piochio
cloudflared --config .tunnel/rong.yml tunnel route dns piochio <tên trang>
cloudflared --config .tunnel/rong.yml tunnel route dns piochio <tên chạy ứng dụng>
```

Tạo `.tunnel/config.yml`, rồi thêm `COMPOSE_PROFILES=mang` vào `.env` và chạy `docker compose up -d`:

```yaml
tunnel: <mã tunnel>
credentials-file: /etc/cloudflared/piochio.json
ingress:
  - hostname: <tên trang>
    service: http://web:3000
  - hostname: <tên chạy ứng dụng>
    service: http://app-host:4000
  - service: http_status:404
```

`.tunnel/piochio.json` là khóa bí mật, không đưa vào git. Đóng trang khỏi mạng ngay: `docker compose stop tunnel`. Mở lại: `docker compose start tunnel`.

Bản xem trước của nhóm có nội dung mẫu: `pnpm db:seed` chạy **đúng một lần** lúc database còn trống, rồi xóa tài khoản và thành viên mẫu. Bản cho giáo viên thật thì không nạp.
