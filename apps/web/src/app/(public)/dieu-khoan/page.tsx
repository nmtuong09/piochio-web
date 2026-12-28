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
        <p className="bao v">Bản nháp để xem bố cục, chờ nhóm duyệt nội dung.</p>
        <h2>1. Dùng game và học liệu</h2>
        <p>
          Thầy cô dùng miễn phí cho việc dạy và học. Mục nào có giấy phép riêng thì ghi ở trang của
          mục đó.
        </p>
        <h2>2. Nội dung có AI</h2>
        <p>AI có thể sai. Thầy cô kiểm tra lại trước khi dùng trên lớp.</p>
        <h2>3. Báo nội dung vi phạm</h2>
        <p>Gửi tới {CONTACT_EMAIL}. Nhóm quyết định ẩn hoặc giữ trong 48 giờ từ lúc nhận.</p>
      </article>
    </Wrap>
  );
}
