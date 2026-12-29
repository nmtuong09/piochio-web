# Việc phải xong trước khi mở trang

Viết ở G11.2, ngày 28/12/2026. Trang **chưa mở được cho giáo viên**: còn các việc dưới đây. Ô trống là chưa làm.

## 1. Nội dung

- [ ] **5 ứng dụng không gọi AI, đã thử trên điện thoại thật.** Đã viết 5 game ở trạng thái đăng trong dữ liệu mẫu (Đua thuyền, Bạn bè hình khối, Vòng quay, Cắt bánh phân số, Phòng thí nghiệm lực), thêm 2 game Nháp. Chưa game nào được thử trên điện thoại thật, chưa được giáo viên bộ môn soát. Máy chủ mới không có sẵn mục nào: mỗi game phải đăng qua `/nhom` (xem [TRIEN-KHAI.md](TRIEN-KHAI.md) mục 3.6).
- [ ] **10 học liệu thật.** Học liệu trong dữ liệu mẫu chỉ để xem giao diện, không đưa lên máy chủ.
- [ ] **3 bài blog thật** (kế hoạch mục 14).
- [ ] Giáo viên bộ môn soát nội dung game và thí nghiệm. Bản chưa soát để Nháp.
- [ ] Thử theo [THU-DIEN-THOAI.md](THU-DIEN-THOAI.md), gồm mở link từ Facebook và Zalo, Safari, mạng 4G (NFR-01, NFR-03).

## 2. Pháp lý và dữ liệu

- [ ] Duyệt chữ ba trang điều khoản, dữ liệu cá nhân, giới thiệu (đang ghi "Bản nháp, chờ duyệt").
- [ ] Đối chiếu Luật 71/2025 (nhãn nội dung AI, BR-02) và luật bảo vệ dữ liệu cá nhân (BR-11, NFR-05) với văn bản gốc.
- [ ] Đồng ý việc lưu mã ngẫu nhiên của trình duyệt (`browser_id`) để đếm lượt dùng.
- [ ] Email liên hệ thật (`CONTACT_EMAIL`, `TEAM_EMAIL`).
- [ ] Trả lời: đưa trò chơi lên mạng có phải xin giấy phép trò chơi điện tử không.
- [ ] `ANALYTICS_ID` để trống tới khi kết luận chuyện xin đồng ý.

## 3. Hạ tầng

- [ ] Tên miền, máy chủ, hai tên máy có HTTPS khác nhau.
- [ ] Ứng dụng OAuth của Google và thử đăng nhập thật (mới kiểm với nhà cung cấp giả).
- [ ] Gửi email thật qua SMTP. Đã có code; cần một tài khoản SMTP, điền `.env` rồi `pnpm email:thu <địa chỉ>` (`TRIEN-KHAI.md` mục 8).
- [ ] Danh sách email thành viên nhóm (`pnpm member:add`).
- [ ] Sao lưu chạy hằng ngày, xóa bản cũ hơn 30 ngày (container `sao-luu`), diễn tập khôi phục một lần trên máy chủ, chép bản sao ra ngoài máy.

## 4. Vận hành

- [ ] **Lịch trực báo cáo** cho ít nhất vài tuần đầu (trang `/nhom/thanh-vien`, hoặc `pnpm duty:set <thứ Hai> <email>`).
- [ ] Người xác nhận đủ điều kiện mở (PA03) và mức phải đạt cho bốn số đo (PA08).

## 5. Công cụ AI (chỉ khi bật công tắc)

Bốn công tắc mặc định tắt. Trang mở được mà không bật công cụ nào: Phòng thí nghiệm, chợ và blog vẫn chạy.

- [ ] Chốt có làm soạn giáo án hay không (PA04). Không làm thì để `LESSON_PLANNER=false`.
- [ ] Tạo bốn mục công cụ bằng `pnpm tool:add`, thêm ảnh và đăng (xem [TRIEN-KHAI.md](TRIEN-KHAI.md) mục 3.7).
- [ ] Chọn hãng AI và đọc điều khoản của hãng (PL15). Nối hãng là việc giao riêng: hiện chỉ có AI giả lập, xem [KET-NOI-AI.md](KET-NOI-AI.md).
- [ ] Chốt số lượt mỗi tuần và trần tiền mỗi tháng (PA05; mặc định 5 lượt, 1.000.000đ).
- [ ] Đo giá thật mỗi lần gọi, thay mức tiền tạm trong mã (`maxCostVnd`).
- [ ] **Đối chiếu tổng chi phí trang ghi với hóa đơn của hãng: lệch không quá 5%** (FR-TK-04), cùng kỳ, cùng đơn vị tiền. Chưa làm được khi chưa có hãng.
- [ ] Thử đề mẫu và giáo án mẫu Toán 8 với hãng thật, giáo viên chấm (FR-MSB-02, FR-DE-02).
- [ ] Làm phim: đưa bộ máy làm phim lên máy chủ, đo thời gian và giá một phim (việc giao riêng). Trước đó để `VIDEO_MAKER=false`.
- [ ] Xưởng game: người phụ trách trang tạo game nối theo giao kèo (X37), và chốt cách ứng dụng của người khác lấy khóa công cụ.
