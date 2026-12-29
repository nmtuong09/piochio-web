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

## G1. Dựng giao diện mẫu với dữ liệu giả (28/12/2026): đã duyệt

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

## G2. Chợ chạy thật (28/12/2026): xong

| Việc                                                             | Trạng thái | Cách đã kiểm                                                                                        |
| ---------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| G2.1 Schema Drizzle, migration, dữ liệu mẫu                      | Xong       | Kiểm thử so `pg_dump` với `schema.sql`: chỉ khác cột `beta_subject`                                 |
| G2.8 `UnitOfWork`, `defineRoute`, `Result`, `Clock`, `recordUse` | Xong       | Kiểm thử trên PostgreSQL thật và kiểm thử khung API                                                 |
| G2.2 Danh sách, lọc, tìm, sắp xếp, phân trang                    | Xong       | FR-CHO-01, 02, 03, 08                                                                               |
| G2.3 Chi tiết, tải học liệu, mục đã ẩn                           | Xong       | `pnpm verify:g2`                                                                                    |
| G2.4 `app-host` (Rust)                                           | Xong       | 13 kiểm thử `cargo test`; ứng dụng thử bị chặn cả trong khung lẫn khi mở thẳng                      |
| G2.9 Khung chạy ứng dụng                                         | Xong       | `pnpm verify:g2`: tắt dịch vụ game, mất file, thử lại, "Mở tab mới"                                 |
| G2.5 Đếm lượt                                                    | Xong       | Bấm 3 lần tính 1, kể cả bấm nhanh ở trình duyệt mới; hôm sau tính thêm 1 (kiểm thử với đồng hồ giả) |
| G2.6 Phòng thí nghiệm đọc bảng `experiments`                     | Xong       | Ẩn hết mục thí nghiệm thì biến mất khỏi `/cong-cu` và trang chủ                                     |
| G2.7 Đua thuyền một file HTML                                    | Xong       | Chơi hết bằng bàn phím; ảnh thay thế khi tắt WebGL (`games/dua-thuyen/verify.mjs`)                  |

Rà lại G1, G2 theo yêu cầu, đã sửa 11 lỗi:

- Game không mở được mà không báo; bấm nhanh bị đếm nhiều lượt; mất database hiện trang lỗi tiếng Anh; chi tiết mục thiếu tác giả, nguồn, link hướng dẫn.
- Tìm kiếm làm mất cách sắp xếp; mục ẩn, nháp, không có trả mã 200 thay vì 404; tải lỗi thiếu nút "Báo cho nhóm"; chữ ở bản nháp sai; ảnh hỏng không có tranh thay; "Mở tab mới" sai chỗ.
- Thêm kiểm thử mang mã FR-TC-01, FR-CC-02, FR-CHO-04, FR-CHO-05.

JavaScript tải lần đầu (bản build, đã nén): `/cho` 167 KB, `/blog` 166 KB, trang chủ 173 KB, chi tiết mục 172 KB (179 KB kể cả phần tải trước). Hai trang sau còn vượt ngưỡng đề xuất 170 KB.

Chưa kiểm: điện thoại thật, Safari; kho S3 (chưa làm); game link ngoài với trang thật (kiểm thử dùng trang giả); trường hợp khung im lặng đủ 10 giây.

Bài blog không có vẫn trả mã 200, vì blog còn là dữ liệu giả; làm ở G4.

Vẫn là dữ liệu giả: blog, khu của nhóm, tài khoản, bình luận, đánh giá, AI, đăng nhập.

## G3. Khu của nhóm chạy thật (28/12/2026): đã duyệt

| Việc                                                    | Trạng thái            | Cách đã kiểm                                                                                                                             |
| ------------------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| G3.1 Đăng nhập Google và đăng nhập thử cho thành viên   | Xong, trừ Google thật | Kiểm thử: không lưu IP, loại trình duyệt, ảnh, token; thiếu đồng ý hoặc không phải thành viên thì không tạo tài khoản                    |
| G3.4 `worker` với pg-boss, hàng đợi email, việc định kỳ | Xong                  | `pnpm verify:g3`: tắt worker, đăng, bật lại thì email vẫn gửi. Kiểm thử việc dọn hằng ngày                                               |
| G3.2 Tải file, tạo và sửa mục, lưu nháp, xem trước      | Xong                  | Kiểm thử loại file theo nội dung; tạo một game từ đầu tới cuối bằng biểu mẫu                                                             |
| G3.3 Đăng, ẩn, hiện lại, email người xem lại            | Xong                  | `pnpm verify:g3`: gọi thẳng API thiếu người xem hoặc xác nhận quyền bị từ chối; ẩn thì trình duyệt khác không còn thấy; link trong email |

Xóa email khỏi `members` thì yêu cầu kế tiếp mất quyền ngay (`pnpm verify:g3` và kiểm thử đăng nhập).

Chưa kiểm: đăng nhập Google thật (chưa có khóa); người không biết code tự đăng một game (mới kiểm bằng script đi biểu mẫu); điện thoại thật, Safari.

Chưa làm: gửi email thật qua SMTP (email ghi vào `.data/outbox`, `worker` từ chối chạy với `EMAIL_DRIVER=smtp`); việc hằng giờ còn trống (G10.2); dọn phim (G9); ảnh và ô "đổi được" của thí nghiệm (biểu mẫu đã duyệt không có); đăng mới mục gọi AI (chờ G8).

Vẫn là dữ liệu giả: blog, nhu cầu, báo cáo, tài khoản, bình luận, đánh giá, AI, đăng nhập của giáo viên.

## G4. Blog và nhu cầu (28/12/2026): đã duyệt

| Việc                                                                  | Trạng thái | Cách đã kiểm                                                                                                                   |
| --------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| G4.1 Soạn, đăng, sửa, ẩn bài, gắn mục của chợ                         | Xong       | Kiểm thử trên PostgreSQL thật (thiếu mục gắn, quyền, người xem; dán mã độc); `pnpm verify:g4` soạn một bài có ảnh, link, video |
| G4.2 Trang blog, bài viết, video, khối mở ứng dụng                    | Xong       | `pnpm verify:g4`: mục còn nháp thì nút ẩn, đăng mục thì nút hiện                                                               |
| G4.3 Chia sẻ, ô xem trước, `sitemap.xml`, `robots.txt`, tiêu đề riêng | Xong       | Đọc mã nguồn trang bằng tên máy quét của Facebook và Zalo                                                                      |
| G4.4 Gửi nhu cầu, trang xem nhu cầu, xóa sau 12 tháng                 | Xong       | Lần thứ 4 trong ngày bị chặn, kể cả gửi cùng lúc; kiểm thử việc xóa                                                            |

Chưa kiểm: dán link thật vào Facebook, Zalo (trang chưa lên mạng); phát video YouTube thật; người không biết code tự viết một bài; điện thoại thật, Safari.

Chưa làm: đo lượt đọc, lượt bấm mở ứng dụng và lượt chia sẻ (G5.2); bình luận (G10.1).

Vẫn là dữ liệu giả: báo cáo, tài khoản, bình luận, đánh giá, AI, đăng nhập của giáo viên.

Rà lại G3, G4 theo yêu cầu, đã sửa 14 điểm:

- Link xem lại cũ gỡ nhầm bản người khác đã xem; bị từ chối khi đăng nhập Google thì thấy trang chữ thô; tự lưu không gửi lại sau khi mất mạng; ẩn bài rồi mở lại thì bị báo "Có người vừa sửa"; bài mất mục đính kèm khi mục nháp được đăng; tên bắt đầu bằng "Nhập" bị đổi đường dẫn; `sitemap.xml` có trang Công cụ khi trang đó trống.
- Ảnh tải lại mỗi lần xem; giới hạn nhu cầu bỏ sót thành viên và báo sai khi chạm trần chung; danh sách nhu cầu lệch số chưa xem; trang xem lại gọi bài là "mục"; người bị gỡ khỏi nhóm thấy tên mẫu; phiên không được gia hạn.
- Thêm kiểm thử cho các lỗi chính (riêng `sitemap.xml` mới kiểm bằng tay); `pnpm verify:g4` có thêm 5 bước.

## G5. Hoàn thiện phần không cần tài khoản (28/12/2026): xong, đã duyệt

| Việc                                                       | Trạng thái               | Cách đã kiểm                                                                |
| ---------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------- |
| G5.1 Nháp ba trang giới thiệu, điều khoản, dữ liệu cá nhân | Xong, chờ duyệt nội dung | Đối chiếu sheet "Dữ liệu người dùng"                                        |
| G5.2 Năm sự kiện đo                                        | Xong                     | `pnpm verify:g5`: cả năm sự kiện in ra khi bấm, không có email              |
| G5.3 Rà an toàn, tốc độ, bàn phím                          | Xong                     | axe không có lỗi nặng ở 21 trang; không kéo ngang ở 360px và khi phóng 200% |
| G5.4 Mục liên quan, khu game livestream                    | Đã có từ G2              | `/cho/[slug]`, `/game-livestream`                                           |

Lighthouse giả lập điện thoại, bản build: trang chủ 0,9 giây, danh sách 2,0, chi tiết 1,8, bài blog 1,9 (ngưỡng 3 giây). CLS 0.

JavaScript lần tải đầu (đã nén): trang chủ 172 KB, `/cho` 166, chi tiết 171, `/blog` 164. Riêng khung Next và React đã khoảng 164 KB; trang chủ và chi tiết còn vượt ngưỡng đề xuất 170 KB.

Sửa thêm khi kiểm: yêu cầu gia hạn phiên (thêm lúc rà G3, G4) treo ở trình duyệt trên mọi trang khu nhóm; trang Báo cáo của nhóm thiếu khai báo `instant`.

Chưa kiểm: trình đọc màn hình thật (mới kiểm bằng axe); công cụ đo thật (chưa có mã); điện thoại Android thật với mạng 4G (NFR-01); Safari.

Cần người giao việc: duyệt chữ ba trang; email liên hệ thật; xác nhận được lưu mã trình duyệt ngẫu nhiên.

## G6. Nghiệm thu giữa chừng (28/12/2026): xong, đã duyệt

| Việc                                               | Trạng thái                                          |
| -------------------------------------------------- | --------------------------------------------------- |
| G6.1 Chạy kiểm thử mục 11, ghi kết quả từng FR     | Xong, bảng dưới                                     |
| G6.2 Hướng dẫn đưa lên máy chủ, sao lưu, khôi phục | [TRIEN-KHAI.md](TRIEN-KHAI.md). Chưa đưa lên đâu    |
| G6.3 Danh sách thử trên điện thoại thật            | [THU-DIEN-THOAI.md](THU-DIEN-THOAI.md). Chưa ai thử |

### Kết quả từng FR đã làm tới G5

"Đạt" là đạt trên máy, với dữ liệu mẫu. Kiểm thử mang mã FR nằm trong `packages/*`, `apps/web/src` và `scripts/thu-g*.ts`.

| FR                                    | Kết quả                                       | Còn lại                                                             |
| ------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| FR-TC-01 Trang chủ                    | Đạt                                           |                                                                     |
| FR-TC-02 Ba trang chữ                 | Đạt phần đã làm                               | Chữ chờ duyệt; hỏi đồng ý lại khi đổi điều khoản ở G7               |
| FR-CC-01 Trang Công cụ AI             | Đạt, sau khi sửa mã 404                       | Công tắc từng công cụ AI ở G9                                       |
| FR-CC-02 Phòng thí nghiệm             | Đạt                                           | Giáo viên bộ môn soát từng thí nghiệm là việc của nhóm              |
| FR-CHO-01, 02, 03 Danh sách, lọc, tìm | Đạt                                           |                                                                     |
| FR-CHO-04 Trang chi tiết              | Đạt                                           | Điểm đánh giá còn là giả (G10)                                      |
| FR-CHO-05 Dùng thử                    | Đạt phần không dùng AI                        | Đăng nhập và tính lượt AI ở G7, G8; chưa thử máy thật               |
| FR-CHO-06 Tải học liệu                | Đạt                                           | Chưa mở file tải về bằng Word, PowerPoint thật                      |
| FR-CHO-07 Gợi ý                       | Đạt                                           | Hiện tối đa 3 mục theo bản mẫu (function list: tối đa 4)            |
| FR-CHO-08 Sắp xếp                     | Đạt                                           |                                                                     |
| FR-CHO-09 Game livestream             | Đạt, sau khi thêm link ở trang chủ            |                                                                     |
| FR-TK-01 Đăng nhập                    | Một phần: thành viên nhóm, bằng đăng nhập thử | Google thật; giáo viên; hướng dẫn khi mở trong Facebook, Zalo (G7)  |
| FR-DG-03 Gửi nhu cầu                  | Đạt                                           |                                                                     |
| FR-ND-01, 02 Tạo, đăng, ẩn mục        | Đạt                                           | Game livestream mới nhận link, chưa nhận ZIP; email chỉ ghi ra file |
| FR-BL-01, 04 Danh sách, soạn bài      | Đạt                                           | Chưa có người không biết code thử đăng bài                          |
| FR-BL-02 Đọc bài                      | Đạt                                           | Đếm người đọc và lượt bấm cần bật công cụ đo                        |
| FR-BL-03 Chia sẻ                      | Đạt trên máy                                  | Chưa dán link vào Facebook, Zalo thật                               |
| FR-QT-01 Nhu cầu                      | Một phần                                      | Báo cáo vi phạm ở G10                                               |
| FR-QT-03 Đo                           | Đạt 5 trên 7 sự kiện                          | Đăng ký (G7), bình luận (G10); chưa gửi tới công cụ đo thật         |

NFR-02 (360px) và NFR-04, NFR-06 đạt trên máy. NFR-01 và NFR-03 chờ máy thật. NFR-05: có kiểm thử giữ danh sách cột chứa dữ liệu cá nhân, nhưng việc đối chiếu luật chưa làm.

Bảy luồng đạt ở 360px và 1280px (14/14). Các phần thuộc G7 trở đi trong luồng (xóa tài khoản, quyết định báo cáo, soạn đề) vẫn chạy trên dữ liệu giả hoặc chưa đi tới.

Sửa khi nghiệm thu:

- Trang chủ thiếu link tới khu game livestream (FR-CHO-09).
- Tắt hết công cụ thì `/cong-cu` trả mã 200 thay vì 404 (FR-CC-01).
- Bảng dữ liệu cá nhân thiếu ngày và bản điều khoản đã đồng ý.
- `pnpm db:seed` giờ từ chối chạy khi database có thành viên hoặc tài khoản không dùng `@example.com`.
- Kịch bản luồng 1 viết riêng cho màn hẹp nên hỏng ở 1280px; đã sửa kịch bản.

## G7. Tài khoản giáo viên (28/12/2026): xong, đã duyệt

| Việc                                                                                            | Trạng thái                        | Cách đã kiểm                                         |
| ----------------------------------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------- |
| G7.1 Đăng nhập giáo viên, hai ô xác nhận, đồng ý lại điều khoản, hướng dẫn trong Facebook, Zalo | Xong trên máy, bằng đăng nhập thử | `pnpm verify:g7`, `auth.db.test.ts`, `login.test.ts` |
| G7.2 Trang tài khoản, xóa tài khoản                                                             | Xong                              | `pnpm verify:g7`, `account.db.test.ts`               |

"Xong khi": không đánh dấu đủ ô thì database không có tài khoản mới; xóa xong đăng ký lại không thấy dữ liệu cũ, lượt dùng trên chợ không giảm.

Sự kiện đo thứ sáu (`sign_up`) đã gửi khi tạo tài khoản.

Chưa kiểm: đăng nhập Google thật (chưa có khóa), nên đường Google mới được kiểm bằng thư viện với một nhà cung cấp giả; Facebook, Zalo trên máy thật (nhận ra bằng chuỗi trình duyệt).

Vẫn là dữ liệu giả: lượt AI, phim trong trang tài khoản (bản chạy thật không hiện), báo cáo, bình luận, đánh giá.

### Rà lại G5, G6, G7 (28/12/2026): đã sửa 10 điểm

1. Mất mạng lúc đăng xuất: báo rõ tài khoản vẫn đang mở, trước đây báo "Đã đăng xuất".
2. Nút chép link có thêm cách chép cho trình duyệt trong Facebook, Zalo; không chép được thì báo.
3. Tên, email dài không còn làm trang tài khoản kéo ngang ở 360px.
4. Bấm "Đăng nhập" khi đang ở trang đăng nhập vẫn nhớ trang cũ.
5. Công cụ đo đếm đủ lượt xem khi chuyển trang; bấm Back không đếm thêm lượt đọc bài.
6. Trang Dữ liệu cá nhân ghi đúng công cụ đo đang bật hay tắt.
7. Bản sao lưu giữ tối đa 30 ngày; có bước xóa lại tài khoản đã xóa khi khôi phục.
8. Trang chủ và Xưởng game không dẫn tới game chưa đăng; hướng dẫn có bước đưa game đầu tiên lên.
9. Xóa file phim lỗi thì tài khoản vẫn xóa xong, việc dọn hằng ngày xóa nốt file.
10. Phần xóa tài khoản nói rõ email ở trang Gửi nhu cầu không xóa theo.

Công cụ đo mới kiểm với mã giả trên bản build, chưa gửi tới Google thật. Việc xóa bản sao lưu theo lịch chưa chạy trên máy chủ nào.

## G8. Máy chủ AI (28/12/2026): xong, đã duyệt

| Việc                                                                                 | Trạng thái | Cách đã kiểm                      |
| ------------------------------------------------------------------------------------ | ---------- | --------------------------------- |
| G8.1 Sổ đăng ký công cụ, AI giả lập, giữ lượt, trừ, trả, trần ngày và tháng          | Xong       | `ai.db.test.ts`, `pnpm verify:g8` |
| G8.2 Giao kèo cho ứng dụng trong khung, ứng dụng thử, [KET-NOI-AI.md](KET-NOI-AI.md) | Xong       | `pnpm verify:g8`                  |

"Xong khi": còn 1 lượt, 10 yêu cầu cùng lúc thì đúng 1 yêu cầu chạy; gửi lại cùng khóa chống trùng không tốn thêm lượt; gỡ thành viên chưa xác nhận tuổi thì lần gọi sau bị từ chối; không thấy khóa bí mật trong JavaScript gửi về trình duyệt.

`pnpm check` đạt 131/131. Các bộ kiểm từ G2 đến G8 và bảy luồng đều đạt.

Chưa làm: trang soạn giáo án, soạn đề vẫn chạy AI giả ngay trên trình duyệt, nối máy chủ ở G9. Chưa có hãng AI thật (PL15). Mức tiền mỗi lần gọi là số tạm.

Thử bằng tay: `pnpm ai-demo:add`, đăng nhập tài khoản nhóm, mở `/cho/ung-dung-thu-ai/mo`.

## G9. Công cụ AI (28/12/2026): xong, đã duyệt

| Việc                                                                | Trạng thái | Cách đã kiểm                                     |
| ------------------------------------------------------------------- | ---------- | ------------------------------------------------ |
| G9.1, G9.2 Soạn giáo án nối máy chủ, sửa kết quả, tải Word          | Xong       | `pnpm verify:g9`, mở file bằng Microsoft Word    |
| G9.5 Soạn đề, chia điểm, tải Word                                   | Xong       | `pnpm verify:g9`, `documents.test.ts`            |
| G9.3 Trang Công cụ AI đọc từ mục công cụ đang bật, công tắc         | Xong       | `catalog.db.test.ts`, `pnpm verify:g9`           |
| G9.4 Làm phim với AI giả lập: hàng đợi, email, sửa, xóa sau 30 ngày | Xong       | `video.db.test.ts`, `state.test.ts`, `verify:g9` |

Chưa kiểm: công tắc tắt trên trang đang chạy (mới kiểm ở truy vấn database); email báo phim xong mới kiểm là đã vào hàng đợi; chạy trên điện thoại thật. Phim là file mẫu 10 giây dựng bằng FFmpeg, chưa có bộ máy làm phim thật và hãng AI thật.

Muốn xem: đặt `LESSON_PLANNER`, `EXAM_BUILDER`, `VIDEO_MAKER` thành `true` trong `.env`, chạy `pnpm dev` và `pnpm worker`, đăng nhập thử vai giáo viên.

## G10. Bình luận và báo cáo (28/12/2026): xong, đã duyệt

| Việc                                                                | Trạng thái | Cách đã kiểm                              |
| ------------------------------------------------------------------- | ---------- | ----------------------------------------- |
| G10.1 Bình luận: gửi, sửa, xóa, ẩn                                  | Xong       | `community.db.test.ts`, `pnpm verify:g10` |
| G10.2 Lịch trực, báo cáo, email, danh sách, quyết định, nhắc 48 giờ | Xong       | `community.db.test.ts`, `pnpm verify:g10` |
| G10.3 Chấm sao                                                      | Xong       | `community.db.test.ts`, `pnpm verify:g10` |

"Xong khi": báo cáo đã mở xem mà chưa quyết định vẫn nằm trong danh sách chưa xong; thành viên nhóm và người chưa dùng thử không chấm sao được.

Chưa kiểm: việc nhắc quá 48 giờ mới kiểm bằng đồng hồ giả, chưa chờ worker chạy theo giờ; email chỉ ghi ra file, chưa gửi thật.

## Rà lại G8, G9, G10 (28/12/2026): đã sửa 16 lỗi

Máy đang có database cũ thì chạy `pnpm db:migrate` (thêm một cột ở `reports`).

- AI: giới hạn số lần hủy; số lượt và ngày có lượt mới lấy từ máy chủ; đầu trang cập nhật sau khi soạn.
- Phim: email khi lỗi, xóa phim lỗi và đã hủy sau 30 ngày, ghi đủ tiền, không báo hỏng khi còn xếp hàng, link hết hạn thì tự xin lại, nói ngày gửi lại được.
- Giáo án, đề: hiện và sửa được cách chấm, đổi được đáp án, nhắc khi rời trang mà chưa tải, số câu phải là số nguyên, báo rõ khi chữ quá dài.
- Cộng đồng: khách không làm đầy giới hạn chung, chặn link dạng `bit.ly/abc`, giữ chữ lúc bị báo cáo, điểm của người đã vào nhóm thôi tính.

`pnpm check` đạt 173/173, các bộ kiểm trình duyệt G2 đến G10 và bảy luồng đều đạt.

Chưa kiểm: nút Lùi của trình duyệt khi đang có bản chưa tải (chỉ nhắc khi bấm link, đóng hoặc tải lại trang); link phim hết hạn sau đúng 10 phút (mới thử bằng cách cho link trả lỗi).

## GA. Game, thí nghiệm và asset 3D (28/12/2026)

Hai game đầu đã được người giao việc duyệt ở điểm dừng, rồi làm tiếp phần còn lại.

| Việc                                                        | Trạng thái | Cách đã kiểm                                                            |
| ----------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| GA.1 Khung game chung, `pnpm game:build <tên>`              | Xong       | `quiz.test.ts`, `verify.mjs`                                            |
| GA.2 Dây chuyền Blender, `assets:build`, `assets:check`, sổ | Xong       | `scripts/assets/rules.test.ts`, ảnh ba góc                              |
| GA.3 AS-01 đến AS-04                                        | Xong       | `pnpm assets:check`, ảnh trong `docs/asset/`                            |
| GA.4 GM-01 Đua thuyền, GM-02 Bạn bè hình khối               | Đã duyệt   | `rules.test.ts`, `verify.mjs`                                           |
| GA.5 GM-03 Vòng quay, GM-04 Cắt bánh phân số                | Xong       | `rules.test.ts`, `verify.mjs`, ảnh chụp                                 |
| GA.6 GM-05 Câu cá ghép vần, GM-06 Thẻ từ trái cây           | Xong       | `rules.test.ts`, `verify.mjs`, ảnh chụp                                 |
| GA.7, GA.8 Khung thí nghiệm, TN-01 đến TN-03                | Xong       | số đo khớp mục 6 của thiết kế (`rules.test.ts`), `verify.mjs`           |
| GA.9 Phim mẫu 10 giây (HyperFrames)                         | Xong       | xem ba khung hình; `node assets/film/build.mjs`                         |
| GA.10 GM-07 hai game livestream (nếu kịp)                   | Chưa làm   | mục livestream ở Phase 1 chỉ nhận link; chưa có thiết kế nhận bình luận |

`verify.mjs` của từng game chạy trong khung khóa đúng CSP, chơi hết bằng bàn phím, chơi được khi tắt WebGL, không gọi mạng; cảnh dưới 100 lượt vẽ và 100.000 tam giác; mở đóng 10 lần bộ nhớ không tăng (đo bằng Chromium trên máy lập trình).

Chưa kiểm: tốc độ trên điện thoại thật; tiếng phát ra loa; giọng đọc tiếng Việt của Bạn bè hình khối (chưa có file thu); giáo viên bộ môn chưa soát nội dung sáu game và ba thí nghiệm. Câu cá ghép vần và Thẻ từ trái cây đang để Nháp trong dữ liệu mẫu.

Muốn xem: `pnpm db:seed`, `pnpm dev`, mở `/cho/<slug>/mo`: `dua-thuyen-hang-dang-thuc`, `ban-be-hinh-khoi`, `vong-quay-goi-so`, `cat-banh-phan-so`, `phong-thi-nghiem-luc`. Hai game Nháp mở bằng tài khoản thành viên nhóm, hoặc mở thẳng file `games/<tên>/dist/<tên>.html` sau `pnpm game:build <tên>`.

## G11. Nghiệm thu toàn trang (28/12/2026): chờ người giao việc nghiệm thu

| Việc                              | Trạng thái                                           |
| --------------------------------- | ---------------------------------------------------- |
| G11.1 Chạy toàn bộ kiểm thử       | Xong                                                 |
| G11.2 Việc phải xong trước khi mở | Xong: [TRUOC-KHI-MO-TRANG.md](TRUOC-KHI-MO-TRANG.md) |

Kết quả trên máy lập trình:

- `pnpm check`: 210/210 (chạy lại 29/12, sau khi rà).
- `verify.mjs` của 7 game: đạt. `verify:g2` đến `verify:g10`: đạt. `pnpm flows`: 14/14 (bảy luồng ở 360px và 1280px).
- `pnpm verify:g11` trên bản build production: đạt ở sáu trạng thái công tắc (bật cả bốn, tắt cả bốn, tắt từng cái).

Đã sửa khi nghiệm thu:

- Tắt soạn bài, soạn đề mà hai API xuất Word vẫn chạy; link xem phim đã ký vẫn mở được khi tắt làm phim. Giờ trả 404.
- FR-MSB-01, FR-MSB-02, FR-DE-01, FR-DE-03 chưa có kiểm thử mang mã trong tên: đã viết thêm.

### Theo yêu cầu

Mỗi FR trong function list có ít nhất một kiểm thử hoặc một bước trong `verify:*` mang mã của nó, và đạt. FR-CHO-09, FR-CC-03, FR-BL-03 chỉ có bước `verify:*`, chưa có kiểm thử đơn vị. "Đạt" là đạt trên máy với đăng nhập giả, email ghi ra file, AI giả lập.

| Nhóm                   | Phần còn chưa kiểm được                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-TC, FR-CHO          | Mở file tải về bằng Word, PowerPoint thật; game link ngoài với trang thật                                                                     |
| FR-CC                  | **FR-CC-03 chưa làm xong:** mới có phần nối, thử bằng ứng dụng thử. Trang tạo game (gõ "Đếm 5 quả táo" ra ba trò) là việc của người phụ trách |
| FR-TK                  | Đăng nhập Google thật; đối chiếu chi phí với hóa đơn hãng AI (FR-TK-04)                                                                       |
| FR-ND, FR-BL, FR-DG    | Email thật; người không biết code tự đăng; dán link vào Facebook, Zalo                                                                        |
| FR-QT                  | Gửi số đo tới công cụ đo thật                                                                                                                 |
| FR-MSB, FR-DE          | Nội dung do hãng AI thật soạn, giáo viên chấm; mở file bằng Word thật                                                                         |
| FR-PH                  | Bộ máy làm phim thật; phim hiện là file mẫu 10 giây                                                                                           |
| NFR-02, NFR-04, 06, 07 | Đạt trên máy                                                                                                                                  |
| NFR-01, NFR-03         | **Chưa kiểm**: cần điện thoại thật, mạng 4G, Safari, trình duyệt trong Facebook, Zalo                                                         |
| NFR-05                 | Chưa đối chiếu với văn bản luật                                                                                                               |

### Rà lại G11 (29/12/2026): đã sửa

- Máy chủ thật không có cách tạo bốn mục công cụ AI: thêm `pnpm tool:add`.
- `worker` vẫn dựng phim khi đã tắt làm phim.
- API của mục thuộc công cụ đã tắt vẫn tính lượt, nhận chấm sao và báo cáo.
- `verify:g11` có kiểm tra đạt dù công tắc không hoạt động (menu, đường dẫn phim): giờ dùng phim thật và link đã ký.
- Thêm kiểm thử xóa nháp khi đăng xuất, khi bấm Xóa nháp, và trả lượt khi AI quá hạn.

Sau khi sửa đã chạy lại: `pnpm check`, build, `verify:g2`, `g9`, `g10`, `g11`, `flows`. Không chạy lại G3 đến G8 và 7 game. Phần `worker` tắt làm phim chỉ kiểm kiểu, chưa có kiểm thử.

## Quản trị, đợt 1: chỉ xem (29/12/2026): chờ duyệt

Làm theo yêu cầu của người giao việc, ngoài function list (thay D-09).

- `/nhom/quan-tri`: số tài khoản, tài khoản mới theo tuần, tiền AI so với trần, công cụ nào đang bật.
- `/nhom/tai-khoan`: tên, email, vai trò, ngày đăng ký, lượt AI tuần này, số phim; tìm và lọc.
- `/nhom/tinh-nang`: bảng tính năng, màn hình và công dụng, chia theo người dùng được. Mỗi tính năng ghi rõ có gì, làm được gì; cuối trang là mọi mục trên chợ lấy từ database. Kiểm thử báo lỗi khi thêm màn hình mà quên ghi vào bảng.
- Chỉ quản trị viên vào được (`pnpm admin:set <email>`); người khác nhận 404.
- Trang Dữ liệu cá nhân đã ghi rõ quản trị viên xem được gì. Vẫn là bản nháp chờ duyệt.

Kiểm bằng `admin.db.test.ts`, `account-table.test.tsx`, `system-features.test.tsx`, `pnpm verify:quan-tri`. Tự xem: `/dev/vao?vai=quantri&to=/nhom/quan-tri`.

Chưa làm: đợt 2 (thêm, gỡ thành viên và xếp lịch trực trên web, nhật ký thao tác), đợt 3 (khóa, xóa tài khoản).

## Bản chạy như máy chủ trên máy của nhóm (29/12/2026): đã mở ra mạng cho nhóm

Dựng theo `docs/TRIEN-KHAI.md` mục 8, thư mục, khóa và database riêng. Đã kiểm trên máy: trang chủ, chợ, blog, một game trong khung cách ly, `/dev/vao` trả 404, worker ghi email ra file, `web` và `worker` tự bật lại khi bị dừng.

Người giao việc đồng ý mở ra mạng ngày 29/12/2026, qua Cloudflare Tunnel, `MEMBERS_ONLY` bật: người ngoài nhóm chỉ thấy trang đăng nhập và hai trang điều khoản. Đã kiểm từ ngoài mạng.

Chưa kiểm: khởi động lại cả máy, đăng nhập Google trọn vẹn.

## Công cụ soạn, đợt 1: dùng được khi chưa có AI (29/12/2026): chờ duyệt

- `/bai-cua-toi`: lưu giáo án, đề vào tài khoản; mở lại, sửa, nhân bản, xóa.
- Nút "Tự soạn, không tốn lượt": khung 5512 hoặc đề trống, thêm bớt câu, tải Word.
- Trộn 2 đến 8 mã đề thành một file Word, kèm bảng đáp án từng mã.

Kiểm bằng `documents.db.test.ts`, `mix.test.ts`, `word.test.ts`, `tool-shell.test.tsx`, `pnpm verify:bai` (360px và 1280px). Chưa kiểm: điện thoại thật, mở file trộn mã bằng Word.

## Đợt 2: thêm thứ để dùng (29/12/2026): chờ duyệt

- Lưu mục yêu thích, xem ở trang Tài khoản; nút "Xem trước" cho học liệu PDF.
- `/cau-lenh`: 9 câu lệnh AI mẫu cho mầm non, tiểu học, THCS. Cần giáo viên soát.
- `/soan-mam-non`: tự soạn kế hoạch hoạt động, tải Word, lưu vào Bài của tôi.

Kiểm bằng `favorites.db.test.ts`, `word.test.ts`, `pnpm verify:bai`. Chưa làm: tạo game từ khuôn (chờ thống nhất với Dũng Lớn). Đã đưa lên trang đang chạy ngày 29/12/2026.

## Đợt 3: vận hành (29/12/2026): đã đưa lên trang đang chạy (chưa thử bằng tài khoản đăng nhập thật, chưa gửi email thật)

- `/nhom/thanh-vien`: thêm, gỡ thành viên, lịch trực 6 tuần, nhật ký thao tác.
- Gửi email qua SMTP (`EMAIL_DRIVER=smtp`), thử bằng `pnpm email:thu <địa chỉ>`. Chưa có tài khoản SMTP nên chưa gửi thật.
- Sao lưu hằng ngày, xóa bản quá 30 ngày. Đã chạy thử trên database thử và khôi phục ra cùng số dòng.

Kiểm bằng `team.db.test.ts`, `smtp.test.ts`, `pnpm verify:quan-tri`. Còn lại: nội dung thật thay cho mục mẫu (nhóm làm), chép bản sao lưu ra ngoài máy.

## Kế tiếp

Chờ nghiệm thu. Nối hãng AI thật và đưa bộ máy làm phim lên máy chủ là hai việc giao riêng.
