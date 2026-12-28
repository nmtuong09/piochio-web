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
- 28/12 G2: `items.beta_subject` là cột thêm duy nhất so với `schema.sql` (nhãn "Bản thử" đã duyệt).
- 28/12 G2: Không dùng bộ chạy migration của Drizzle vì nó đòi quyền tạo schema; `migrate.ts` tự chạy các file SQL, ghi vào `public.migrations`. Phần Drizzle không tả được (`unlogged`, `deferrable`, `include`, view, quyền) viết tay ở cuối migration đầu.
- 28/12 G2: Bản chép `schema.sql` và `quyen.sql` nằm trong `packages/adapters/src/db/` để kiểm thử so được mà không cần repo tài liệu.
- 28/12 G2: Kiểm thử database dùng Testcontainers với `postgres:18`, tắt container dọn dẹp (Ryuk) để khỏi tải thêm image. `pnpm check` cần Docker.
- 28/12 G2: Hình vẽ, ảnh và kiểu game của mục mẫu lấy theo `slug` từ `apps/web/src/mock`; database chỉ giữ ảnh tải lên (G3). Mục ngoài dữ liệu mẫu hiện hình chung.
- 28/12 G2: Game mẫu khác Đua thuyền để `launch_kind = 'builtin'`, chạy bằng trình chơi giả của G1 cho tới GA.
- 28/12 G2: Dữ liệu mẫu có 14 mục Đã đăng: 12 theo kế hoạch, thêm `cho-ban-an` và phòng thí nghiệm địa hình vì `/dev/man-hinh` trỏ tới. Lệnh nạp chỉ chạy với database trên máy và không đè mục không có tiền tố "[Mẫu]".
- 28/12 G2: Chưa dùng `use cache` cho chợ: chưa có đường ghi nào từ web để xóa nhãn. Làm cùng `revalidateTag` ở G3.3.
- 28/12 G2: Giới hạn "Báo cho nhóm": 5 lần một giờ mỗi `browser_id`, thêm trần chung 60 lần một giờ vì bỏ cookie là có mã mới.
- 28/12 G2: `app-host` và web mới đọc kho file trên máy; S3 làm khi có nơi đặt máy chủ.
- 28/12 G2: Thêm biến `APP_HOST_DB_PASSWORD` (cho `compose.yaml`) và `DATA_DIR`. `pnpm env:setup` tự thêm biến đầu vào `.env` cũ.
- 28/12 G2: Công tắc `LESSON_PLANNER`, `EXAM_BUILDER`, `GAME_WORKSHOP`, `VIDEO_MAKER` chưa ẩn mục nào; làm ở G9 cùng API, để giao diện đã duyệt còn xem được.
- 28/12 G2: `apps/web/src/proxy.ts` trả mã 404 cho mục không có, nháp hoặc đã ẩn, vì Next gửi mã 200 trước khi trang đọc database. Mỗi lần mở thẳng một mục thêm một câu truy vấn nhỏ. Proxy không thay việc kiểm quyền ở trang.
- 28/12 G2: Đoạn `app-host` chèn vào file game gửi thêm tin `piochio:served` cho trang chính. Khung cô lập báo "load" cả khi lỗi, nên thiếu tin này sau 1 giây thì hiện hộp lỗi.
- 28/12 G2: Trình duyệt gửi các lần đếm lượt nối tiếp nhau, để lần sau có sẵn `browser_id` của lần đầu.
- 28/12 G2: Khai `sideEffects: false` ở `packages/core` và `packages/contracts` để bớt JavaScript gửi xuống trình duyệt.
- 28/12 G2: Ảnh hỏng hiện tranh mặc định `public/mau/mac-dinh.svg`.
- 28/12 G3: Thêm thư viện `sharp` (thiết kế chưa ghi): nén ảnh tải lên, thu về tối đa 1600px và bỏ thông tin vị trí chụp.
- 28/12 G3: `packages/core` khai thêm lib `DOM` để dùng `URL`, `TextDecoder`; vẫn không import thư viện ngoài Zod.
- 28/12 G3: Đăng mục đòi đủ trường theo "Dữ liệu phải nộp": nội dung AI, có gọi AI, tên tác giả hoặc nguồn; phòng thí nghiệm cần ít nhất một thí nghiệm. Đã sửa kiểm thử cũ theo, vì luật trước thiếu.
- 28/12 G3: Ảnh chỉ bắt buộc với mục chưa từng đăng hoặc đã từng có ảnh tải lên, để mục mẫu (dùng tranh vẽ) còn sửa và đăng lại được.
- 28/12 G3: Vai thành viên là phiên đăng nhập thật cộng bảng `members`. Cookie `piochio_dev_role` chỉ còn giả vai giáo viên tới G7. `/dev/vao?vai=nhom` đăng nhập thật bằng tài khoản mẫu.
- 28/12 G3: Thêm nút "Đăng nhập thử bằng tài khoản mẫu" ở trang đăng nhập, chỉ hiện khi `DEV_LOGIN` bật.
- 28/12 G3: Gửi email qua SMTP làm khi triển khai; bây giờ chỉ ghi vào `outbox`.
- 28/12 G3: Chưa dùng `use cache` và `revalidateTag` (hẹn trước ở G2): trang chợ đọc thẳng database nên ẩn mục có tác dụng ngay. Thêm cache khi đo thấy cần.
- 28/12 G3: Hỏi lại điều khoản khi đổi phiên bản (`/api/account/consent`) làm ở G7 cùng tài khoản giáo viên.
- 28/12 G3: Quyết định về báo cáo không còn ẩn mục ở giao diện giả; nối thật ở G10.2.
- 28/12 G4: Bài gắn được nhiều mục (theo "Dữ liệu bài blog"); giữ ô chọn như bản mẫu, mục đã chọn hiện thành danh sách bên dưới.
- 28/12 G4: Trang nhu cầu thêm ô lọc theo môn cạnh ô cấp học (FR-QT-01).
- 28/12 G4: Đăng bài đòi có nội dung và khai "có nội dung do AI viết không". Đã sửa kiểm thử cũ theo.
- 28/12 G4: Tác giả bài luôn là "Nhóm Piochio" vì biểu mẫu soạn bài đã duyệt không có ô tác giả.
- 28/12 G4: Mục chưa ghi bài hướng dẫn thì lấy bài Hướng dẫn đã đăng mới nhất gắn mục đó. Link hướng dẫn trỏ về bài của trang này chỉ hiện khi bài đang đăng.
- 28/12 G4: Ảnh và video trong bài chỉ lưu mã; ảnh dán từ trang khác bị bỏ. Thêm hộp nhỏ để nhập link và link YouTube (bản mẫu chỉ có nút).
- 28/12 G4: Tắt gửi thẻ mô tả muộn (`htmlLimitedBots`) để mọi máy quét link, kể cả Zalo, đọc được trong `<head>`.
- 28/12 G4: Trang không có ảnh chụp dùng `public/mau/chia-se.png` khi chia sẻ, vì Facebook và Zalo không đọc SVG.
- 28/12 G4: Giới hạn nhu cầu 3 lần mỗi ngày (giờ Việt Nam) đếm trong bảng `needs`, thêm trần theo giờ vì xóa cookie là có mã trình duyệt mới.
- 28/12 G4: Bài mẫu bỏ khối video giả, vì không có video thật để nhúng.
- 28/12 Rà G3, G4: Link "Tôi chưa xem" chỉ có tác dụng với lần đăng mới nhất. Bấm link của lần đăng cũ thì trang báo không cần ẩn.
- 28/12 Rà G3, G4: Bài lưu mã mục đính kèm thay cho đường dẫn, vì đường dẫn đổi khi mục nháp được đăng.
- 28/12 Rà G3, G4: Người có tài khoản nhưng đã bị gỡ khỏi nhóm là khách, và đăng nhập lại thì bị từ chối, cho tới khi mở tài khoản giáo viên (G7 phải sửa bước kiểm ở `auth.ts` và `session.ts`).
- 28/12 Rà G3, G4: Phiên đăng nhập được gia hạn khi mở khu của nhóm, vì trang không tự ghi được cookie.
- 28/12 Rà G3, G4: Nhu cầu do thành viên gửi được đếm bằng mã suy từ email với khóa bí mật; bảng `needs` không lộ ai gửi.
- 28/12 Rà G3, G4: Trang nhu cầu hiện 200 nhu cầu mới nhất cộng mọi nhu cầu chưa xem.
- 28/12 Rà G3, G4: Kiểm thử đường về của Google bằng GitHub giả, cùng đoạn xử lý trong thư viện, vì Google cần chữ ký thật.
- 28/12 G5: Công cụ đo là Google Analytics, chỉ nạp ở khu công khai khi có `ANALYTICS_ID` dạng `G-...`. Trang xem lại không nạp. Khi bật, tắt "enhanced measurement" trong tài khoản đo để không gửi thêm địa chỉ có từ khóa tìm kiếm.
- 28/12 G5: `item_try` tính cả khi bấm thẻ thí nghiệm và ảnh mục; `share` gửi khi bấm Chép link, Facebook hoặc Zalo, chưa phải lúc mở hộp.
- 28/12 G5: Bảng dữ liệu cá nhân thêm ba dòng theo sheet "Dữ liệu người dùng" mà bản mẫu chưa có; cột "Gửi ra ngoài nhóm" viết thành đoạn dưới bảng để giữ ba cột đã duyệt.
- 28/12 G5: Gợi ý mục liên quan giữ 3 mục như bản mẫu (function list ghi tối đa 4).
- 28/12 G5: Đo tốc độ bằng Lighthouse 13 (`pnpm dlx`, không thêm vào dự án), giả lập điện thoại, trên bản build chạy ở máy.
- 28/12 G6: Trang chủ thêm một dòng chữ dẫn tới khu game livestream, chỉ hiện khi có game đã đăng. Function list (FR-CHO-09) yêu cầu link này, bản mẫu không vẽ.
- 28/12 G6: Mã 404 của `/cong-cu` khi tắt hết công cụ xét trong `proxy.ts`, như trang chi tiết.

## Để ý ở giai đoạn sau

- G2.1: nhãn "Bản thử" đã duyệt, nhưng biểu mẫu mục của nhóm trong bản mẫu chưa có ô nhập tên bộ môn chưa soát.
- G3, G4: mục gọi AI cần ô xác nhận đã nối máy chủ (kế hoạch 6.3); bản mẫu chưa có ô và câu chữ.
- G3.2: ô "Bản thử" trong biểu mẫu mục vẫn chưa có (bản mẫu không có ô).
- G7: biểu mẫu thí nghiệm chưa thu ảnh và ô "đổi được".
- G5: biểu mẫu soạn bài chưa có ô tác giả ("Dữ liệu bài blog" cho chọn tên thành viên).
