import type { Metadata } from "next";
import { readPublicEnv } from "@/env";
import { Breadcrumb, Wrap } from "@/ui/layout";
import { DataTable } from "./data-table";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Dữ liệu cá nhân" };

export default function PrivacyPage() {
  const { CONTACT_EMAIL, ANALYTICS_ID } = readPublicEnv();
  return (
    <Wrap>
      <article className="doc than">
        <Breadcrumb trail={[{ label: "Trang chủ", href: "/" }, { label: "Dữ liệu cá nhân" }]} />
        <h1>Dữ liệu cá nhân</h1>
        <p className="bao v">Bản nháp, chờ duyệt. Cập nhật ngày 29/12/2026.</p>
        <p>Trang này nói rõ Piochio lưu gì, để làm gì, và thầy cô xóa bằng cách nào.</p>
        <p className="bao t">
          Piochio không thu thập thông tin học sinh. Học sinh chơi mà không cần tạo tài khoản.
        </p>
        <DataTable />
        <h2>Ai trong nhóm xem được</h2>
        <p>
          Quản trị viên của nhóm xem được danh sách tài khoản: tên, email, ngày đăng ký, đã xác nhận
          là giáo viên hay chưa, số lượt AI trong tuần và số phim. Danh sách đó không có nội dung
          thầy cô nhập.
        </p>
        <h2>Gửi ra ngoài nhóm</h2>
        <p>Nhóm không bán dữ liệu. Chỉ những thứ sau được gửi cho bên khác:</p>
        <ul>
          <li>Nội dung thầy cô nhập khi soạn bài hoặc làm phim bằng AI: gửi cho hãng AI.</li>
          <li>
            Hành vi trên trang và loại thiết bị: gửi cho công cụ đo, không kèm tên và email.{" "}
            {ANALYTICS_ID ? "Công cụ đo là Google Analytics." : "Công cụ đo đang tắt."}
          </li>
        </ul>
        <h2>Lưu trên máy của thầy cô</h2>
        <p>
          Trang đặt cookie để giữ đăng nhập và một mã trình duyệt ngẫu nhiên. Bản nháp soạn giáo án,
          soạn đề và danh sách mục đã chơi nằm trong trình duyệt, không gửi lên máy chủ.
        </p>
        <h2>Muốn xóa dữ liệu</h2>
        <p>
          Có tài khoản thì vào trang Tài khoản, bấm Xóa tài khoản. Không có tài khoản thì viết tới{" "}
          {CONTACT_EMAIL}.
        </p>
        <p>
          Nhóm giữ bản sao lưu tối đa 30 ngày để phòng khi hỏng máy. Dữ liệu đã xóa còn nằm trong
          bản sao lưu tới khi bản đó hết hạn.
        </p>
      </article>
    </Wrap>
  );
}
