import type { Metadata } from "next";
import { readPublicEnv } from "@/env";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { DataTable } from "./data-table";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Dữ liệu cá nhân" };

export default function PrivacyPage() {
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <Wrap>
      <article className="doc than">
        <Breadcrumb trail={[{ label: "Trang chủ", href: "/" }, { label: "Dữ liệu cá nhân" }]} />
        <h1>Dữ liệu cá nhân</h1>
        <p>Trang này nói rõ Piochio lưu gì, để làm gì, và thầy cô xóa bằng cách nào.</p>
        <p className="bao t">
          Piochio không thu thập thông tin học sinh. Học sinh chơi mà không cần tạo tài khoản.
        </p>
        <DataTable />
        <h2>Muốn xóa dữ liệu</h2>
        <p>
          Có tài khoản thì vào trang Tài khoản, bấm Xóa tài khoản. Không có tài khoản thì viết tới{" "}
          {CONTACT_EMAIL}.
        </p>
      </article>
    </Wrap>
  );
}
