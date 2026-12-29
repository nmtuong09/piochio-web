# Kế hoạch nội dung: 2 bộ bài mẫu và 60 game

Bản 3, ngày 29/12/2026. Chờ duyệt.

## Tóm tắt

- **Bài: chỉ 2 bộ**, một Toán và một Lý. Mỗi bộ gồm giáo án, slide, phiếu kèm đáp án.
- **Game là phần chính: đủ 60 game**, 20 game mỗi cấp mầm non, tiểu học, THCS. Đã có 5, nhóm đang giữ 3, **làm mới 52**.
- Làm mẫu 2 bộ bài và 3 game trước, nhóm duyệt rồi làm tiếp.

Danh sách 90 bộ bài của bản 2 để dành, xem lại bằng `git show 8c05b26:docs/KE-HOACH-NOI-DUNG.md`.

## 1. Quy tắc chung

1. Không chép chữ, hình, bài tập của sách giáo khoa. Chỉ bám tên bài và yêu cầu cần đạt.
2. Tên và hình của game tự làm, không giống sản phẩm khác.
3. Mọi thứ do AI soạn đều ghi "có nội dung AI", nạp ở trạng thái Nháp, có người soát mới đăng.
4. Không thu tên trẻ, không xếp hạng giữa các bé, không quảng cáo.

## 2. Hai bộ bài

| Môn                                      | Bài                                               | Game đi kèm     |
| ---------------------------------------- | ------------------------------------------------- | --------------- |
| Toán 8, tập một                          | Bài 9. Phân tích đa thức thành nhân tử (trang 42) | Mở khoá đa thức |
| Lý (phần vật lí của Khoa học tự nhiên 7) | Bài 16. Sự phản xạ ánh sáng (trang 78)            | Gương dẫn sáng  |

- Giáo án theo Công văn 5512, Phụ lục IV. Slide 10–14 trang.
- Phiếu 15 phút thử bốn dạng câu của Công văn 7991: nhiều lựa chọn, Đúng/Sai, trả lời ngắn, tự luận. Phải đọc bản gốc công văn này trước, hiện mới có bản tóm tắt.

## 3. Danh sách 60 game

### 12 khuôn chơi

Mỗi khuôn viết một lần trong `packages/game-kit`, game chỉ khác hình, chuyện kể và dữ liệu.

| Khuôn                | Cách chơi                                  | Lấy ý từ                     |
| -------------------- | ------------------------------------------ | ---------------------------- |
| K1 Chọn đáp án       | Trả lời để nhân vật tiến lên               | Đã có (`quiz-game.ts`)       |
| K2 Kéo thả phân loại | Đưa vật về đúng nhóm, đủ số lượng          | Bài tập xếp nhóm trong lớp   |
| K3 Lật cặp           | Tìm hai thẻ hợp nhau                       | Trò lật hình                 |
| K4 Xếp thứ tự        | Sắp các bước, mốc thời gian, từ trong câu  | `vault-puzzle`, `word-forge` |
| K5 Hai đội một bảng  | Hai đội thay phiên trên màn chiếu          | Ô ăn quan, `baamboozle-grid` |
| K6 Chọn tình huống   | Mỗi lựa chọn dẫn tới hệ quả khác           | `tycoon-reigns`              |
| K7 Lô tô             | Gọi từ, học sinh dò trên phiếu in          | Lô tô dân gian               |
| K8 Mê cung, đường đi | Ra lệnh từng bước để tới đích              | Mê cung giấy, thẻ lệnh       |
| K9 Ghép mảnh         | Ghép tranh, bản đồ, hình khối              | Xếp hình, thất xảo bản       |
| K10 Ô chữ            | Trả lời hàng ngang, tìm từ khoá dọc        | Ô chữ trên lớp               |
| K11 Mô phỏng nhỏ     | Kéo thanh trượt, xem kết quả, đạt mục tiêu | Phòng thí nghiệm đang có     |
| K12 Gõ nhịp          | Chạm đúng nhịp                             | Gõ đệm trong giờ nhạc        |

Các mẫu bắn súng, chém, đua tốc độ và gõ phím nhanh trong thư viện 24 game không dùng: khó chơi trên màn chiếu và điện thoại, dễ thành chơi mà không học.

### Mầm non

Chạm một ngón, có lời đọc, không cần biết chữ, không tính giờ, sai thì được gợi ý.

| #   | Game                  | Khuôn | Luyện gì               | Tình trạng       |
| --- | --------------------- | ----- | ---------------------- | ---------------- |
| 1   | Bạn bè hình khối      | K1    | Khối vuông, cầu, trụ   | Đã có            |
| 2   | Cho bạn ăn            | K2    | Đếm                    | Nhóm có, chờ tệp |
| 3   | Gọi bạn lên thuyền    | K2    | Đếm                    | Nhóm có, chờ tệp |
| 4   | Nhảy từng ô           | K8    | Đếm                    | Nhóm có, chờ tệp |
| 5   | Vườn quả của bé       | K2    | Đếm trong phạm vi 10   | Đợt 1            |
| 6   | Tìm đôi trong rừng    | K3    | Ghi nhớ, tên con vật   | Đợt 1            |
| 7   | Nghe âm tìm chữ       | K1    | Chữ o, ô, ơ            | Đợt 1            |
| 8   | Hôm nay bạn thấy sao? | K1    | Nhận biết cảm xúc      | Đợt 1            |
| 9   | Bé qua đường          | K6    | An toàn giao thông     | Đợt 1            |
| 10  | Bướm lớn lên          | K4    | Vòng đời của bướm      | Đợt 1            |
| 11  | Rửa tay cùng gấu      | K4    | Các bước rửa tay       | Đợt 2            |
| 12  | Trống lắc trống cơm   | K12   | Nhịp                   | Đợt 2            |
| 13  | Thú con tìm mẹ        | K2    | Phân loại              | Đợt 2            |
| 14  | Dọn đồ chơi           | K2    | To, nhỏ, màu sắc       | Đợt 2            |
| 15  | Ghép tranh quê em     | K9    | Quan sát               | Đợt 2            |
| 16  | Đường về tổ           | K8    | Trái, phải, lên, xuống | Đợt 2            |
| 17  | Ai kêu đấy?           | K1    | Nghe tiếng con vật     | Đợt 2            |
| 18  | Lô tô rau củ          | K7    | Từ vựng                | Đợt 2            |
| 19  | Mặc gì hôm nay?       | K2    | Thời tiết              | Đợt 2            |
| 20  | Đến lượt ai?          | K6    | Chờ đến lượt           | Đợt 2            |

### Tiểu học

| #   | Game                    | Khuôn | Bài gắn với                      | Tình trạng |
| --- | ----------------------- | ----- | -------------------------------- | ---------- |
| 1   | Câu cá ghép vần         | K1    | Tiếng Việt 1                     | Đã có      |
| 2   | Cắt bánh phân số        | K1    | Toán 4, phân số                  | Đã có      |
| 3   | Thẻ từ trái cây         | K1    | Tiếng Anh                        | Đã có      |
| 4   | Kiến trúc sư đo góc     | K11   | Toán 4, Bài 8                    | Đợt 1      |
| 5   | Xưởng ghép câu          | K4    | Tiếng Việt 3, Bài 6 và 10        | Đợt 1      |
| 6   | Giọt nước đi vòng quanh | K4    | Khoa học 4, Bài 2                | Đợt 1      |
| 7   | Siêu thị nhí            | K2    | Tự nhiên và Xã hội 2, Bài 12     | Đợt 1      |
| 8   | Dòng thời gian đất nước | K4    | Lịch sử và Địa lí 5, Bài 9 và 15 | Đợt 1      |
| 9   | Đi bộ tới trường        | K6    | Đạo đức 3, Bài 9                 | Đợt 1      |
| 10  | A day with Mai          | K3    | Tiếng Anh 4, Unit 2              | Đợt 1      |
| 11  | Ô ăn quan phép tính     | K5    | Toán 2–4                         | Đợt 2      |
| 12  | Cầu bập bênh trung bình | K11   | Toán 4, Bài 46                   | Đợt 2      |
| 13  | Ai ăn ai?               | K4    | Khoa học 4, Bài 29               | Đợt 2      |
| 14  | Bắt bóng cho đèn        | K11   | Khoa học 4, Bài 8                | Đợt 2      |
| 15  | Rô-bốt nghe lệnh        | K8    | Tin học 4, Bài 14                | Đợt 2      |
| 16  | Ghép bản đồ biển đảo    | K9    | Lịch sử và Địa lí 5, Bài 3       | Đợt 2      |
| 17  | Lô tô bảng nhân         | K7    | Toán 3                           | Đợt 2      |
| 18  | Phần cứng hay phần mềm? | K2    | Tin học 4, Bài 1                 | Đợt 2      |
| 19  | Nhà mình an toàn        | K6    | Công nghệ 3, Bài 6               | Đợt 2      |
| 20  | Thất xảo muôn thú       | K9    | Mĩ thuật, Toán hình              | Đợt 2      |

### THCS

| #   | Game                        | Khuôn | Bài gắn với                   | Tình trạng |
| --- | --------------------------- | ----- | ----------------------------- | ---------- |
| 1   | Đua thuyền hằng đẳng thức   | K1    | Toán 8, Bài 6                 | Đã có      |
| 2   | Mở khoá đa thức             | K4    | Toán 8, Bài 9                 | Đợt 1      |
| 3   | Gương dẫn sáng              | K11   | KHTN 7, Bài 16                | Đợt 1      |
| 4   | Vườn quang hợp              | K11   | KHTN 7, Bài 23                | Đợt 1      |
| 5   | Dựng kinh đô                | K6    | Lịch sử 7, Bài 11             | Đợt 1      |
| 6   | Thám tử thông tin           | K2    | Tin học 8, Bài 2              | Đợt 1      |
| 7   | Một tháng tiêu tiền         | K6    | GDCD 8, Bài 8                 | Đợt 1      |
| 8   | Village weekend             | K3    | Tiếng Anh 8, Unit 2           | Đợt 1      |
| 9   | Ô chữ Hịch tướng sĩ         | K10   | Ngữ văn 8                     | Đợt 1      |
| 10  | Đấu trường ôn tập           | K5    | Mọi môn, thầy cô nhập câu hỏi | Đợt 1      |
| 11  | Đo tốc độ trước cổng trường | K11   | KHTN 7, Bài 8                 | Đợt 2      |
| 12  | Kéo điểm giữ tỉ lệ          | K11   | Toán 8, Bài 15                | Đợt 2      |
| 13  | Hải trình phát kiến         | K8    | Lịch sử 7, Bài 2              | Đợt 2      |
| 14  | Ghép hình chiếu             | K9    | Công nghệ 8, Bài 2            | Đợt 2      |
| 15  | Nhà không giật điện         | K6    | Công nghệ 8, Bài 12           | Đợt 2      |
| 16  | Vòng lặp cứu rô-bốt         | K8    | Tin học 8, Bài 14             | Đợt 2      |
| 17  | Ghép bản đồ châu Á          | K9    | Địa lí 7, Bài 5               | Đợt 2      |
| 18  | Save the river              | K6    | Tiếng Anh 8, Unit 7           | Đợt 2      |
| 19  | Nhịp cồng chiêng            | K12   | Âm nhạc 7                     | Đợt 2      |
| 20  | Lên tiếng hay im lặng?      | K6    | Trải nghiệm 9, chống bắt nạt  | Đợt 2      |

## 4. Thứ tự và thời gian

Đây là phần máy của em, ước tính trước khi làm. Sẽ tính lại sau đợt mẫu.

| Đợt    | Làm gì                                                                        | Ước tính  | Xong khi                           |
| ------ | ----------------------------------------------------------------------------- | --------- | ---------------------------------- |
| 0. Mẫu | 2 bộ bài. 3 game: _Vườn quả của bé_, _Kiến trúc sư đo góc_, _Mở khoá đa thức_ | 1–1,5 giờ | Nhóm duyệt khuôn                   |
| 1      | 19 game còn lại ghi "Đợt 1", gồm _Gương dẫn sáng_                             | 4–6 giờ   | Mỗi game có người soát và chơi thử |
| 2      | 30 game ghi "Đợt 2"                                                           | 6–8 giờ   | Như trên                           |

Sau 60 game thì chọn game mới theo lượt dùng và nhu cầu giáo viên gửi. Đã có đủ 12 khuôn nên thêm game chủ yếu là thêm hình và dữ liệu.

Người soát: nếu mỗi game mất 20 phút thì 60 game là khoảng **20 giờ**. Con số 20 phút là giả định.

| Rủi ro                                 | Cách xử lý                                                         |
| -------------------------------------- | ------------------------------------------------------------------ |
| Sai đáp án                             | Kiểm tự động câu trùng, thiếu đáp án; người soát giải lại từng câu |
| 60 game na ná nhau                     | Mỗi khuôn tối đa 9 game, mỗi game có câu chuyện và hình riêng      |
| Máy không có giọng đọc tiếng Việt      | Thu âm lời đọc cho game mầm non                                    |
| Chồng việc với trang tạo game (WS-005) | Báo Dũng Lớn trước đợt 1, đề nghị dùng chung khuôn                 |

---

# Hướng dẫn

## 5. Thầy cô dùng game trên lớp

**Trước giờ học, 3 phút**

1. Vào Chợ, chọn cấp học và môn, mở game.
2. Chơi thử một lượt trên đúng máy sẽ chiếu. Game mầm non thì thử loa.
3. Đọc thẻ hướng dẫn của game (mẫu ở mục 6).

**Trong giờ, 5–10 phút**

1. Nói mục tiêu bằng một câu: "Chơi xong các con biết…".
2. Chọn một cách chơi:
   - _Cả lớp một màn hình_: học sinh giơ tay chọn, thầy cô bấm.
   - _Hai đội_: thay phiên lên bấm.
   - _Mỗi em một máy_: gửi link, chơi ở nhà hoặc phòng máy.
3. Sau mỗi câu khó, dừng lại hỏi "Vì sao?" trước khi bấm tiếp.

**Sau khi chơi, 2 phút**

1. Hỏi một câu không có trong game để biết các em hiểu hay đoán.
2. Chấm sao cho game. Thấy sai thì bấm Báo cáo.

## 6. Thẻ hướng dẫn đi kèm mỗi game

Game nào cũng phải có thẻ này, đăng thành bài hướng dẫn ngắn trên blog. Ví dụ:

> **Gương dẫn sáng** · Khoa học tự nhiên 7, Bài 16
>
> **Luyện gì:** góc phản xạ bằng góc tới.
> **Thời gian:** 8 phút. **Cần:** máy chiếu hoặc điện thoại.
> **Cách chơi:** xoay gương để tia sáng tới được ngọn đèn. Mỗi màn thêm một gương.
> **Hỏi trước khi chơi:** Tia sáng gặp gương thì đi hướng nào?
> **Hỏi sau khi chơi:** Tia tới hợp với pháp tuyến 30° thì tia phản xạ hợp với pháp tuyến bao nhiêu độ?
> **Hay sai:** đo góc với mặt gương thay vì với pháp tuyến.

## 7. Thầy cô dùng bộ bài

1. Tải ba tệp: giáo án, slide, phiếu.
2. Điền tên trường, tổ, họ tên. Sửa số phút và ví dụ cho hợp lớp mình.
3. Chiếu slide theo thứ tự giáo án. Game nằm ở phần Luyện tập.
4. In phiếu, không in trang đáp án.

## 8. Người soát

Người soát khác người làm. Có một dòng chưa đạt thì trả lại, ghi rõ câu số mấy sai gì.

- [ ] Đã chơi hết game, giải lại mọi câu, đáp án đúng và chỉ có một đáp án đúng
- [ ] Trả lời sai thì game giải thích vì sao
- [ ] Hiểu cách chơi trong 10 giây
- [ ] Chơi được trên điện thoại và trên máy chiếu
- [ ] Mầm non: không cần biết chữ, không có cảnh thua hay doạ
- [ ] Có thẻ hướng dẫn, đúng bài, đúng lớp
- [ ] Bộ bài: giáo án, slide, phiếu khớp nhau và dạy vừa số tiết

## 9. Đưa lên web

1. Đăng nhập, vào khu Nhóm. Game thì tạo mục mới ở phần game và ứng dụng, bộ bài thì vào **Học liệu → Tải học liệu lên**.
2. Đặt tên, chọn cấp, môn, mục đích dùng, thêm 1–5 ảnh. Mỗi học liệu chứa một tệp, nên một bộ bài là ba mục.
3. Chọn "có nội dung AI", rồi lưu nháp và gửi link cho người soát.
4. Soát đạt thì chọn tên người đã xem lại, xác nhận bản quyền, bấm Đăng.
5. Đăng thẻ hướng dẫn thành bài blog, gắn với game.

Các mục `SGK …` ở trạng thái Nháp là sách của NXB Giáo dục, chỉ để nhóm tham khảo. **Không bấm Đăng.**

## 10. Người làm game

1. Chọn khuôn ở mục 3. Khuôn chưa có thì viết trong `packages/game-kit` kèm kiểm thử.
2. Tạo `games/<ten-game>` theo mẫu `games/cau-ca`. Với game hỏi đáp, câu hỏi để riêng trong `questions.json`: câu hỏi, lựa chọn, số thứ tự đáp án đúng, giải thích.
3. Game hỏi đáp tối thiểu 20 câu, mầm non tối thiểu 10 lượt, game mô phỏng tối thiểu 6 màn.
4. Chạy `pnpm game:build` và `verify.mjs` của game.
5. Xem ở màn 360px và màn chiếu, tắt tiếng, bật giảm chuyển động.
6. Viết thẻ hướng dẫn rồi mới gửi soát.

---

# Cần chốt

1. Ai soát game mầm non, tiểu học, THCS? Đợt mẫu cần mỗi cấp một người.
2. Ai giữ tệp ba trò _Cho bạn ăn_, _Gọi bạn lên thuyền_, _Nhảy từng ô_?
3. Ai thu âm lời đọc cho game mầm non?
