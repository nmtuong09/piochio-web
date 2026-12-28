import type { Metadata } from "next";
import { readPublicEnv } from "@/env";
import { Breadcrumb, Wrap } from "@/ui/layout";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Điều khoản sử dụng" };

export default function TermsPage() {
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <Wrap>
      <article className="doc than">
        <Breadcrumb trail={[{ label: "Trang chủ", href: "/" }, { label: "Điều khoản sử dụng" }]} />
        <h1>Điều khoản sử dụng</h1>
        <p className="bao v">Bản nháp, chờ duyệt. Cập nhật ngày 28/12/2026.</p>
        <h2>1. Dùng game và học liệu</h2>
        <p>
          Thầy cô dùng miễn phí cho việc dạy và học. Mục nào có giấy phép riêng thì ghi ở trang của
          mục đó.
        </p>
        <h2>2. Nội dung có AI</h2>
        <p>AI có thể sai. Thầy cô kiểm tra lại trước khi dùng trên lớp.</p>
        <h2>3. Tài khoản</h2>
        <p>
          Chơi game, làm thí nghiệm và tải học liệu không cần tài khoản. Công cụ AI chỉ dành cho
          người từ 18 tuổi, là giáo viên.
        </p>
        <h2>4. Những gì thầy cô gửi lên</h2>
        <p>
          Không ghi tên hay thông tin của học sinh vào bất kỳ ô nào. Bình luận chỉ có chữ, không
          chèn link. Nhóm ẩn bình luận và nội dung không phù hợp với trẻ em.
        </p>
        <h2>5. Báo nội dung vi phạm</h2>
        <p>Gửi tới {CONTACT_EMAIL}. Nhóm quyết định ẩn hoặc giữ trong 48 giờ từ lúc nhận.</p>
        <h2>6. Đổi điều khoản</h2>
        <p>
          Khi điều khoản đổi, trang ghi ngày cập nhật và hỏi thầy cô đã có tài khoản đồng ý lại ở
          lần đăng nhập sau.
        </p>
      </article>
    </Wrap>
  );
}
