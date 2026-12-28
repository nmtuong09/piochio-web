import type { Metadata } from "next";
import Link from "next/link";
import { readPublicEnv } from "@/env";
import { Breadcrumb, Wrap } from "@/ui/layout";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Giới thiệu Piochio" };

export default function AboutPage() {
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <Wrap>
      <article className="doc than">
        <Breadcrumb trail={[{ label: "Trang chủ", href: "/" }, { label: "Giới thiệu Piochio" }]} />
        <h1>Giới thiệu Piochio</h1>
        <p className="bao v">Bản nháp, chờ duyệt.</p>
        <p>
          Piochio là nơi một nhóm nhỏ chia sẻ trò chơi, thí nghiệm, học liệu và công cụ AI cho giáo
          viên. Thầy cô tìm theo cấp học và môn, bấm là dùng.
        </p>
        <h2>Nhóm chọn nội dung thế nào</h2>
        <p>
          Mỗi mục có một thành viên khác xem lại trước khi đăng. Mục có nội dung AI đều được ghi rõ.
        </p>
        <h2>Thiếu thứ thầy cô cần?</h2>
        <p>
          Thầy cô <Link href="/gui-nhu-cau">gửi nhu cầu cho nhóm</Link>, không cần tài khoản.
        </p>
        <h2>Liên hệ</h2>
        <p>Góp ý, báo lỗi hoặc báo nội dung vi phạm: {CONTACT_EMAIL}.</p>
      </article>
    </Wrap>
  );
}
