/**
 * Bảng tính năng cho quản trị viên. Thêm hay bỏ một màn hình thì sửa ở đây;
 * `system-features.test.tsx` báo lỗi khi bảng thiếu màn hình nào.
 */
export type Feature = {
  name: string;
  /** Tên màn hình và đường dẫn. `[...]` là phần thay đổi theo từng mục. */
  screens: { name: string; path: string }[];
  use: string;
  /** Trên màn hình đó có gì, làm được việc gì. */
  details: string[];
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
        use: "Giới thiệu nhanh, tìm kiếm, dẫn tới mục được dùng nhiều, công cụ AI và bài blog.",
        details: [
          "Ô tìm kiếm, kèm vài từ khóa gợi ý",
          "Chọn nhanh cấp học: Mầm non, Tiểu học, THCS, THPT",
          "6 mục được dùng nhiều nhất trên chợ",
          "Dải công cụ AI và phòng thí nghiệm",
          "Thử trả lời một câu của game Đua thuyền",
          "3 bài blog mới nhất, nút gửi nhu cầu",
        ],
      },
      {
        name: "Chợ ứng dụng, học liệu",
        screens: [{ name: "Chợ", path: "/cho" }],
        use: "Tìm và lọc theo cấp học, môn, mục đích; sắp xếp theo lượt dùng hoặc mới nhất.",
        details: [
          "Có ba loại: trò chơi, công cụ (thí nghiệm và công cụ AI), học liệu để tải",
          "Tìm theo tên, gõ không dấu cũng được",
          "Lọc theo cấp học, môn hoặc lĩnh vực mầm non, mục đích dùng; mỗi lựa chọn ghi sẵn số mục",
          "Sắp xếp: dùng nhiều nhất hoặc mới nhất",
          "12 mục một trang; gửi link thì người nhận thấy đúng bộ lọc đó",
        ],
      },
      {
        name: "Xem chi tiết một mục",
        screens: [{ name: "Trang chi tiết", path: "/cho/[slug]" }],
        use: "Đọc giới thiệu, xem đánh giá, tải học liệu, chia sẻ link, báo cáo vi phạm.",
        details: [
          "Ảnh minh họa, mô tả, cấp học, môn, dùng để làm gì, người làm, số lượt dùng",
          "Nhãn cho biết mục có nội dung AI hoặc là bản thử chưa được giáo viên bộ môn soát",
          "Nút chơi, làm thí nghiệm, mở công cụ, hoặc tải file Word, PowerPoint, PDF",
          "Danh sách thí nghiệm bên trong, link bài hoặc video hướng dẫn",
          "Chấm 1 đến 5 sao kèm nhận xét: cần đăng nhập và đã dùng mục đó; từ 3 đánh giá mới hiện điểm",
          "Chia sẻ link, báo cáo vi phạm, gợi ý 3 mục cùng cấp và môn",
          "Đánh dấu yêu thích",
          "Xem học liệu PDF, Word, PowerPoint ngay trên trang, hoặc mở toàn màn hình",
        ],
      },
      {
        name: "Dùng thử ngay trên web",
        screens: [{ name: "Màn chơi", path: "/cho/[slug]/mo" }],
        use: "Chơi game, làm thí nghiệm, mở ứng dụng mà không phải cài đặt.",
        details: [
          "Mở toàn màn hình để chiếu lên lớp",
          "Ứng dụng chạy trong khung cách ly, không đọc được tài khoản người dùng",
          "Quá 10 giây chưa mở được thì hiện nút thử lại và báo cho nhóm",
        ],
      },
      {
        name: "Công cụ AI và Phòng thí nghiệm",
        screens: [{ name: "Công cụ AI", path: "/cong-cu" }],
        use: "Gom các công cụ AI và thí nghiệm vào một chỗ để chọn.",
        details: [
          "Giới thiệu từng công cụ AI: thầy cô nhập gì, nhận lại gì",
          "Phòng thí nghiệm: lọc theo môn, mỗi thí nghiệm mở đầu bằng một câu hỏi",
          "Bốn bước làm thí nghiệm: đoán, đổi, đo, kết luận",
          "Thí nghiệm không cần đăng nhập; công cụ AI thì cần",
        ],
      },
      {
        name: "Game cho livestream",
        screens: [{ name: "Game cho livestream", path: "/game-livestream" }],
        use: "Khu riêng cho game chơi khi phát trực tiếp.",
        details: [
          "Danh sách game dành cho người livestream trên TikTok",
          "Tách khỏi chợ: không hiện trong kết quả tìm kiếm của giáo viên",
        ],
      },
      {
        name: "Blog",
        screens: [
          { name: "Danh sách bài", path: "/blog" },
          { name: "Đọc bài", path: "/blog/[slug]" },
        ],
        use: "Hướng dẫn sử dụng, xem video, mở ứng dụng ngay từ bài; đăng nhập thì bình luận được.",
        details: [
          "Ba chuyên mục: Hướng dẫn sử dụng, Dạy học với AI, Tin từ Piochio",
          "Trong bài có ảnh, video YouTube, nút mở ngay ứng dụng được nhắc tới",
          "Bình luận, sửa và xóa bình luận của mình, báo cáo bình luận khác",
          "Chia sẻ link bài",
        ],
      },
      {
        name: "Gửi nhu cầu",
        screens: [{ name: "Gửi nhu cầu", path: "/gui-nhu-cau" }],
        use: "Giáo viên nói mình cần ứng dụng gì để nhóm chọn làm tiếp.",
        details: [
          "Chọn cấp học, môn hoặc lĩnh vực, mô tả thứ mình cần",
          "Không cần tài khoản; để lại email nếu muốn được trả lời",
          "Email tự xóa sau 12 tháng",
        ],
      },
      {
        name: "Thông tin về trang",
        screens: [
          { name: "Giới thiệu", path: "/gioi-thieu" },
          { name: "Điều khoản", path: "/dieu-khoan" },
          { name: "Dữ liệu cá nhân", path: "/du-lieu-ca-nhan" },
        ],
        use: "Cho biết Piochio là ai, quy định sử dụng, lưu dữ liệu gì và xóa bằng cách nào.",
        details: [
          "Nhóm là ai, chọn nội dung thế nào, liên hệ ở đâu",
          "Quy định sử dụng",
          "Trang lưu dữ liệu gì, giữ bao lâu, xóa bằng cách nào",
        ],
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
        details: [
          "Đăng nhập bằng Google, không có mật khẩu riêng",
          "Lần đầu: đồng ý điều khoản, xác nhận từ 18 tuổi và là giáo viên",
          "Xong thì quay lại đúng trang đang xem",
        ],
      },
      {
        name: "Tài khoản của mình",
        screens: [{ name: "Tài khoản", path: "/tai-khoan" }],
        use: "Xem lượt AI còn lại, tải phim đã làm, đăng xuất, tự xóa tài khoản.",
        details: [
          "Số lượt AI còn lại trong tuần và ngày được cấp lại",
          "Danh sách mục yêu thích",
          "Phim đã làm: tải phim, tải phụ đề, xem tiến độ; phim giữ 30 ngày",
          "Đăng xuất",
          "Tự xóa tài khoản (thành viên nhóm thì phải nhờ gỡ quyền trước)",
        ],
      },
      {
        name: "Câu lệnh AI mẫu",
        screens: [{ name: "Câu lệnh mẫu", path: "/cau-lenh" }],
        use: "Lấy câu lệnh viết sẵn để dán vào công cụ AI bất kỳ.",
        details: [
          "Chia theo mầm non, tiểu học, THCS; chỗ cần điền để trong ngoặc vuông",
          "Bấm một nút để sao chép; không cần đăng nhập",
        ],
      },
      {
        name: "Kế hoạch hoạt động mầm non",
        screens: [{ name: "Soạn hoạt động mầm non", path: "/soan-mam-non" }],
        use: "Tự soạn kế hoạch hoạt động trên khung trống, tải Word, lưu lại.",
        details: [
          "Chọn lĩnh vực, độ tuổi, số phút; khung mục đích, chuẩn bị, tiến hành",
          "Tải Word và lưu cần đăng nhập; chưa có AI",
        ],
      },
      {
        name: "Bài của tôi",
        screens: [{ name: "Bài của tôi", path: "/bai-cua-toi" }],
        use: "Giữ giáo án, đề đã soạn để mở lại, sửa tiếp, nhân bản hoặc xóa.",
        details: [
          "Lưu từ màn soạn giáo án và soạn đề, tối đa 100 bài mỗi tài khoản",
          "Mở lại để sửa, tải Word, trộn mã đề; không tốn lượt AI",
          "Chỉ tài khoản đã lưu mới mở được trên trang",
        ],
      },
      {
        name: "Soạn giáo án",
        toolKey: "lesson",
        screens: [{ name: "Màn soạn giáo án", path: "/cho/ke-hoach-bai-day-thcs/mo" }],
        use: "AI soạn bản nháp theo khung Công văn 5512, thầy cô sửa rồi tải file Word.",
        details: [
          "Nhập môn, lớp, bộ sách, số tiết, tên bài, yêu cầu riêng",
          "Nhận mục tiêu và bốn hoạt động: mở đầu, hình thành kiến thức, luyện tập, vận dụng",
          "Sửa chữ ngay trên trang, rồi tải file Word",
          "Tự soạn trên khung 5512 trống, không tốn lượt; lưu vào Bài của tôi",
          "Dùng chung lượt AI hằng tuần với soạn đề",
          "Hiện trả nội dung mẫu, chưa nối AI thật",
        ],
      },
      {
        name: "Soạn đề kiểm tra",
        toolKey: "exam",
        screens: [{ name: "Màn soạn đề", path: "/cho/soan-de/mo" }],
        use: "AI soạn đề trắc nghiệm, tự luận kèm đáp án; tải file Word, đáp án ở trang riêng.",
        details: [
          "Tự soạn đề trống, thêm bớt câu, không tốn lượt",
          "Trộn 2 đến 8 mã đề, kèm bảng đáp án từng mã",
          "Lưu vào Bài của tôi để dùng lại",
          "Loại đề: 15 phút, 45 phút, phiếu ôn tập",
          "Chọn môn, lớp, phạm vi, số câu trắc nghiệm và tự luận, độ khó",
          "Đính kèm file Word, .txt hoặc chọn từ Học liệu làm tài liệu nguồn, tối đa 3",
          "Nhận đề kèm đáp án, sửa ngay trên trang",
          "Tải file Word, đáp án nằm ở trang riêng",
          "Hiện trả nội dung mẫu, chưa nối AI thật",
        ],
      },
      {
        name: "Xưởng game",
        toolKey: "game-workshop",
        screens: [{ name: "Màn Xưởng game", path: "/cho/xuong-tro-choi/mo" }],
        use: "Gõ một câu để nhận trò chơi. Mới làm xong phần kết nối, chưa có trang tạo game.",
        details: [
          "Mục giới thiệu trên chợ và đường gọi AI qua máy chủ đã có",
          "Chưa có trang tạo game",
        ],
      },
      {
        name: "Làm phim ngắn",
        toolKey: "video",
        screens: [{ name: "Màn làm phim", path: "/cho/lam-phim-ngan/mo" }],
        use: "Kể nội dung, duyệt phân cảnh, nhận phim có lời đọc và phụ đề.",
        details: [
          "Nhập tên phim, nội dung, kiểu hình, khung ngang hoặc dọc, thời lượng, giọng đọc",
          "Xem và sửa phân cảnh trước khi AI vẽ hình",
          "Theo dõi tiến độ, dừng giữa chừng, đóng trang rồi quay lại lấy phim",
          "Xem, tải phim và phụ đề; được yêu cầu sửa một lần",
          "Mỗi người 1 phim một tuần; phim lỗi không mất lượt",
          "Hiện trả phim mẫu, chưa nối bộ máy làm phim thật",
        ],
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
        details: [
          "Lọc nhu cầu theo cấp học, môn",
          "Xem email nếu người gửi để lại, đánh dấu đã xem",
          "Danh sách mục trên chợ chưa có bài hướng dẫn",
        ],
      },
      {
        name: "Xử lý báo cáo",
        screens: [{ name: "Báo cáo", path: "/nhom/bao-cao" }],
        use: "Ẩn hoặc giữ nguyên nội dung bị báo cáo, ghi lý do, trong 48 giờ.",
        details: [
          "Báo cáo về mục trên chợ và về bình luận",
          "Lý do: bản quyền, sai kiến thức, không hợp với trẻ em, không chạy được",
          "Đếm giờ còn lại trong 48 giờ, đánh dấu báo cáo gấp",
          "Ẩn nội dung hoặc giữ nguyên, có ghi lý do",
          "Biết ai trực tuần này",
        ],
      },
      {
        name: "Quản lý học liệu",
        screens: [
          { name: "Danh sách học liệu", path: "/nhom/hoc-lieu" },
          { name: "Tải học liệu lên", path: "/nhom/hoc-lieu/moi" },
          { name: "Sửa học liệu", path: "/nhom/hoc-lieu/[id]" },
        ],
        use: "Tải lên, sửa, đăng, ẩn phiếu bài tập, tranh, bài giảng.",
        details: [
          "Nhận file Word, PowerPoint, PDF tới 20 MB, không nhận file có macro",
          "Khai tên, mô tả, cấp học, môn, mục đích dùng, 1 đến 5 ảnh minh họa",
          "Lọc theo Nháp, Đã đăng, Đã ẩn",
          "Xem trước, lưu nháp; muốn đăng phải chọn người đã xem lại và xác nhận bản quyền",
          "Thay file, ẩn học liệu đã đăng, hiện lại khi cần",
        ],
      },
      {
        name: "Quản lý game và ứng dụng",
        screens: [
          { name: "Danh sách mục", path: "/nhom/muc" },
          { name: "Tạo mục", path: "/nhom/muc/moi" },
          { name: "Sửa mục", path: "/nhom/muc/[id]" },
        ],
        use: "Tạo, sửa, đăng, ẩn game, thí nghiệm, ứng dụng.",
        details: [
          "Lọc theo Nháp, Đã đăng, Đã ẩn",
          "Khai tên, mô tả, cấp học, môn, mục đích dùng",
          "Tải 1 đến 5 ảnh, một file HTML tới 20 MB, hoặc dán link",
          "Ghi rõ nội dung do AI tạo, tác giả, nguồn và giấy phép",
          "Xem trước, lưu nháp; muốn đăng phải chọn người đã xem lại và xác nhận bản quyền",
          "Ẩn mục đã đăng, hiện lại khi cần",
        ],
      },
      {
        name: "Quản lý bài blog",
        screens: [
          { name: "Danh sách bài", path: "/nhom/bai" },
          { name: "Viết bài", path: "/nhom/bai/moi" },
          { name: "Sửa bài", path: "/nhom/bai/[id]" },
        ],
        use: "Soạn, đăng, sửa, ẩn bài viết.",
        details: [
          "Soạn bài với tiêu đề, chữ đậm, danh sách, trích dẫn, link, ảnh, video YouTube",
          "Chọn chuyên mục, ảnh đại diện, gắn mục trên chợ vào bài",
          "Bản nháp tự lưu mỗi 10 giây",
          "Đăng, sửa, ẩn; cũng cần người xem lại như mục trên chợ",
        ],
      },
      {
        name: "Báo mình chưa xem lại",
        screens: [{ name: "Xác nhận người xem lại", path: "/xem-lai/[token]" }],
        use: "Mở từ email. Người bị ghi nhầm là đã xem lại bấm vào đây để báo.",
        details: [
          "Bấm một nút là mục hoặc bài bị ẩn khỏi trang",
          "Link dùng một lần, hết hạn sau 7 ngày",
          "Email hiện chỉ ghi ra file trên máy chủ, chưa gửi đi thật",
        ],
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
        details: [
          "Số thành viên, giáo viên đã xác nhận, tài khoản chưa xác nhận",
          "Số tài khoản mới theo từng tuần",
          "Tiền AI đã dùng so với trần",
          "Công cụ AI nào đang bật, đang tắt",
        ],
      },
      {
        name: "Danh sách tài khoản",
        screens: [{ name: "Tài khoản", path: "/nhom/tai-khoan" }],
        use: "Biết ai đang có tài khoản, vai trò gì, dùng bao nhiêu lượt AI.",
        details: [
          "Tên, email, vai trò, ngày đăng ký, lượt AI tuần này, số phim",
          "Tìm theo tên hoặc email, lọc theo vai trò",
          "Thành viên nhóm chưa đăng nhập lần nào",
          "Mới chỉ xem được: chưa thêm, khóa hay xóa tài khoản ở đây",
        ],
      },
      {
        name: "Thành viên và lịch trực",
        screens: [{ name: "Thành viên", path: "/nhom/thanh-vien" }],
        use: "Thêm, gỡ thành viên nhóm và phân công người trực báo cáo.",
        details: [
          "Thêm bằng email Google và tên; gỡ thì mất quyền ngay",
          "Phân công người trực cho tuần này và 5 tuần tới",
          "Nhật ký ai đã làm gì, giữ 12 tháng",
          "Quyền quản trị không đặt được ở đây, phải dùng lệnh trên máy",
        ],
      },
      {
        name: "Tính năng hệ thống",
        screens: [{ name: "Tính năng", path: "/nhom/tinh-nang" }],
        use: "Bảng này: tra tính năng nằm ở màn hình nào, dùng để làm gì.",
        details: [
          "Từng tính năng, màn hình, việc làm được, ai dùng được",
          "Mọi mục đang có trên chợ, kể cả bản nháp, đã ẩn và công cụ đang tắt",
        ],
      },
    ],
  },
];
