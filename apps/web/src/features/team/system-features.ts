/**
 * Bảng tính năng cho quản trị viên. Thêm hay bỏ một màn hình thì sửa ở đây;
 * `system-features.test.tsx` báo lỗi khi bảng thiếu màn hình nào.
 */
export type Feature = {
  name: string;
  /** Tên màn hình và đường dẫn. `[...]` là phần thay đổi theo từng mục. */
  screens: { name: string; path: string }[];
  use: string;
  /** Công cụ có công tắc riêng. */
  toolKey?: "lesson" | "exam" | "game-workshop" | "video";
};

export const FEATURE_GROUPS: { title: string; features: Feature[] }[] = [
  {
    title: "Ai cũng dùng được",
    features: [
      {
        name: "Trang chủ",
        screens: [{ name: "Trang chủ", path: "/" }],
        use: "Giới thiệu nhanh, tìm kiếm, dẫn tới mục mới, công cụ AI và bài blog.",
      },
      {
        name: "Chợ ứng dụng, học liệu",
        screens: [{ name: "Chợ", path: "/cho" }],
        use: "Tìm và lọc theo cấp học, môn, mục đích; sắp xếp theo lượt dùng hoặc mới nhất.",
      },
      {
        name: "Xem chi tiết một mục",
        screens: [{ name: "Trang chi tiết", path: "/cho/[slug]" }],
        use: "Đọc giới thiệu, xem đánh giá, tải học liệu, chia sẻ link, báo cáo vi phạm.",
      },
      {
        name: "Dùng thử ngay trên web",
        screens: [{ name: "Màn chơi", path: "/cho/[slug]/mo" }],
        use: "Chơi game, làm thí nghiệm, mở ứng dụng mà không phải cài đặt.",
      },
      {
        name: "Công cụ AI và Phòng thí nghiệm",
        screens: [{ name: "Công cụ AI", path: "/cong-cu" }],
        use: "Gom các công cụ AI và thí nghiệm vào một chỗ để chọn.",
      },
      {
        name: "Game cho livestream",
        screens: [{ name: "Game cho livestream", path: "/game-livestream" }],
        use: "Khu riêng cho game chơi khi phát trực tiếp.",
      },
      {
        name: "Blog",
        screens: [
          { name: "Danh sách bài", path: "/blog" },
          { name: "Đọc bài", path: "/blog/[slug]" },
        ],
        use: "Hướng dẫn sử dụng, xem video, mở ứng dụng ngay từ bài; đăng nhập thì bình luận được.",
      },
      {
        name: "Gửi nhu cầu",
        screens: [{ name: "Gửi nhu cầu", path: "/gui-nhu-cau" }],
        use: "Giáo viên nói mình cần ứng dụng gì để nhóm chọn làm tiếp.",
      },
      {
        name: "Thông tin về trang",
        screens: [
          { name: "Giới thiệu", path: "/gioi-thieu" },
          { name: "Điều khoản", path: "/dieu-khoan" },
          { name: "Dữ liệu cá nhân", path: "/du-lieu-ca-nhan" },
        ],
        use: "Cho biết Piochio là ai, quy định sử dụng, lưu dữ liệu gì và xóa bằng cách nào.",
      },
    ],
  },
  {
    title: "Giáo viên đã đăng nhập",
    features: [
      {
        name: "Đăng nhập",
        screens: [{ name: "Đăng nhập", path: "/dang-nhap" }],
        use: "Vào bằng tài khoản Google, đồng ý điều khoản, xác nhận là giáo viên.",
      },
      {
        name: "Tài khoản của mình",
        screens: [{ name: "Tài khoản", path: "/tai-khoan" }],
        use: "Xem lượt AI còn lại, tải phim đã làm, đăng xuất, tự xóa tài khoản.",
      },
      {
        name: "Soạn giáo án",
        toolKey: "lesson",
        screens: [{ name: "Màn soạn giáo án", path: "/cho/ke-hoach-bai-day-thcs/mo" }],
        use: "AI soạn bản nháp theo khung Công văn 5512, thầy cô sửa rồi tải file Word.",
      },
      {
        name: "Soạn đề kiểm tra",
        toolKey: "exam",
        screens: [{ name: "Màn soạn đề", path: "/cho/soan-de/mo" }],
        use: "AI soạn đề trắc nghiệm, tự luận kèm đáp án; tải file Word, đáp án ở trang riêng.",
      },
      {
        name: "Xưởng game",
        toolKey: "game-workshop",
        screens: [{ name: "Màn Xưởng game", path: "/cho/xuong-tro-choi/mo" }],
        use: "Gõ một câu để nhận trò chơi. Mới có phần nối, chưa có trang tạo game.",
      },
      {
        name: "Làm phim ngắn",
        toolKey: "video",
        screens: [{ name: "Màn làm phim", path: "/cho/lam-phim-ngan/mo" }],
        use: "Kể nội dung, duyệt phân cảnh, nhận phim có lời đọc và phụ đề.",
      },
    ],
  },
  {
    title: "Thành viên nhóm",
    features: [
      {
        name: "Xem nhu cầu",
        screens: [{ name: "Nhu cầu", path: "/nhom" }],
        use: "Đọc nhu cầu giáo viên gửi, đánh dấu đã xem, thấy mục nào chưa có hướng dẫn.",
      },
      {
        name: "Xử lý báo cáo",
        screens: [{ name: "Báo cáo", path: "/nhom/bao-cao" }],
        use: "Ẩn hoặc giữ nguyên nội dung bị báo cáo, ghi lý do, trong 48 giờ.",
      },
      {
        name: "Quản lý mục trên chợ",
        screens: [
          { name: "Danh sách mục", path: "/nhom/muc" },
          { name: "Tạo mục", path: "/nhom/muc/moi" },
          { name: "Sửa mục", path: "/nhom/muc/[id]" },
        ],
        use: "Tạo, sửa, đăng, ẩn ứng dụng và học liệu.",
      },
      {
        name: "Quản lý bài blog",
        screens: [
          { name: "Danh sách bài", path: "/nhom/bai" },
          { name: "Viết bài", path: "/nhom/bai/moi" },
          { name: "Sửa bài", path: "/nhom/bai/[id]" },
        ],
        use: "Soạn, đăng, sửa, ẩn bài viết.",
      },
      {
        name: "Báo mình chưa xem lại",
        screens: [{ name: "Xác nhận người xem lại", path: "/xem-lai/[token]" }],
        use: "Mở từ email. Người bị ghi nhầm là đã xem lại bấm vào đây để báo.",
      },
    ],
  },
  {
    title: "Quản trị viên",
    features: [
      {
        name: "Tổng quan",
        screens: [{ name: "Tổng quan", path: "/nhom/quan-tri" }],
        use: "Xem số tài khoản, tiền AI so với trần, công cụ nào đang bật.",
      },
      {
        name: "Danh sách tài khoản",
        screens: [{ name: "Tài khoản", path: "/nhom/tai-khoan" }],
        use: "Biết ai đang có tài khoản, vai trò gì, dùng bao nhiêu lượt AI.",
      },
      {
        name: "Tính năng hệ thống",
        screens: [{ name: "Tính năng", path: "/nhom/tinh-nang" }],
        use: "Bảng này: tra tính năng nằm ở màn hình nào, dùng để làm gì.",
      },
    ],
  },
];
