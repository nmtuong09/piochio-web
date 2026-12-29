const ROWS: [string, string, string][] = [
  ["Mã trình duyệt ngẫu nhiên", "Đếm lượt dùng, giới hạn số lần gửi nhu cầu", "12 tháng"],
  [
    "Nhu cầu và email, nếu thầy cô ghi",
    "Chọn việc làm tiếp, trả lời thầy cô",
    "12 tháng, hoặc tới khi có yêu cầu xóa",
  ],
  [
    "Lượt dùng và lượt AI",
    "Đếm lượt, sắp xếp chợ, đo tỷ lệ quay lại",
    "Xóa tài khoản thì xóa số lượt AI; lượt dùng chỉ còn tổng số của từng mục",
  ],
  [
    "Tên, email từ Google",
    "Nhận ra tài khoản, tính lượt AI, để quản trị viên biết ai đang có tài khoản",
    "Tới khi xóa tài khoản",
  ],
  [
    "Lời xác nhận từ 18 tuổi, là giáo viên; ngày và bản điều khoản đã đồng ý",
    "Chỉ giáo viên mới gọi được AI; biết thầy cô đã đồng ý bản nào",
    "Tới khi xóa tài khoản",
  ],
  [
    "Nội dung nhập vào mẫu soạn bài",
    "Gửi cho hãng AI để soạn",
    "Bản nháp nằm trên máy thầy cô, xóa khi đăng xuất",
  ],
  [
    "Giáo án, đề, kế hoạch hoạt động thầy cô bấm lưu vào Bài của tôi",
    "Mở lại, sửa tiếp. Lưu trên máy chủ Piochio",
    "Tới khi thầy cô xóa bài hoặc xóa tài khoản",
  ],
  [
    "Mục trên chợ thầy cô đánh dấu yêu thích",
    "Tìm lại nhanh ở trang Tài khoản",
    "Tới khi thầy cô bỏ đánh dấu hoặc xóa tài khoản",
  ],
  [
    "Nội dung và phim làm bằng công cụ phim",
    "Gửi cho hãng AI để dựng, giữ phim cho thầy cô tải",
    "30 ngày sau khi phim xong",
  ],
  [
    "Thành viên nhóm: ai đăng, ai xem lại, ai xác nhận quyền dùng nội dung, lúc nào",
    "Biết ai chịu trách nhiệm nội dung",
    "Chừng nào nội dung còn trên trang, kể cả khi người đó đã rời nhóm",
  ],
  [
    "Thành viên nhóm: ai đã thêm, gỡ thành viên hay đổi lịch trực, kèm tên và email người bị tác động",
    "Kiểm lại khi có việc sai",
    "12 tháng",
  ],
  [
    "Hành vi trên trang, loại thiết bị (chỉ khi nhóm bật công cụ đo)",
    "Đo kết quả",
    "Theo cài đặt của công cụ đo",
  ],
  [
    "Bình luận, đánh giá, báo cáo",
    "Hiện trên trang, xử lý vi phạm",
    "Xóa tài khoản thì chuyển thành ẩn danh",
  ],
];

export function DataTable() {
  return (
    <table className="bangdl dl-cuon">
      <thead>
        <tr>
          <th>Dữ liệu</th>
          <th>Để làm gì</th>
          <th>Giữ bao lâu</th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([data, purpose, keep]) => (
          <tr key={data}>
            <td data-n="" className="dam">
              {data}
            </td>
            <td data-n="Để làm gì">{purpose}</td>
            <td data-n="Giữ bao lâu">{keep}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
