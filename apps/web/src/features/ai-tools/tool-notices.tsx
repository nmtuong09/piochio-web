import { LoginLink } from "@/ui/login-link";
import { Mascot } from "../../art/figures";
import { LinkButton } from "../../ui/button";
import { Wrap } from "../../ui/layout";
import type { ToolState } from "./tool-state";

const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...options }).format(
    new Date(iso),
  );

/** Báo lỗi hoặc hết lượt, đặt ngay trên biểu mẫu. */
export function ToolNotices({ state }: { state: ToolState<unknown> }) {
  // Lỗi không phải do AI (hết phiên, điều khoản đổi, gửi quá nhiều): nói đúng câu của máy chủ.
  if (state.step === "failed" && state.code === "OTHER") {
    return (
      <div className="bao d" role="alert">
        <h3 aria-level={2}>Chưa soạn được</h3>
        <p>{state.message} Nội dung thầy cô nhập vẫn còn.</p>
      </div>
    );
  }
  if (state.step === "failed") {
    return (
      <div className="bao d" role="alert">
        <h3 aria-level={2}>AI chưa soạn xong</h3>
        <p>Lượt này không bị trừ, nội dung thầy cô nhập vẫn còn. Thầy cô bấm soạn lại nhé.</p>
      </div>
    );
  }
  if (state.step !== "blocked") return null;
  if (state.code === "BUDGET_REACHED") {
    const day = format(state.resetAt, { day: "2-digit", month: "2-digit" });
    return (
      <div className="bao v" role="alert">
        <h3 aria-level={2}>Hôm nay trang đã dùng hết phần AI</h3>
        <p>Thầy cô quay lại sau 0 giờ ngày {day}. Lượt của thầy cô vẫn còn.</p>
      </div>
    );
  }
  const weekday = format(state.resetAt, { weekday: "long" }).replace("Thứ", "thứ");
  const date = format(state.resetAt, { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <div className="bao v" role="alert">
      <h3 aria-level={2}>Thầy cô đã dùng hết lượt tuần này</h3>
      <p>
        Có lượt mới vào {weekday}, {date}. Bản đã soạn vẫn sửa và tải được nếu trang còn mở.
      </p>
    </div>
  );
}

/** Màn chặn khách ở công cụ bắt đăng nhập ngay. */
export function GuestGate({
  title,
  text,
  introHref,
}: {
  title: string;
  text: string;
  introHref: string;
}) {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <div className="trong">
          <Mascot pose="vui" className="banvo" />
          <h1 tabIndex={-1}>{title}</h1>
          <p>{text}</p>
          <div className="hang">
            <LoginLink size="large" />
            <LinkButton href={introHref} variant="outline" size="large">
              Xem lại giới thiệu
            </LinkButton>
          </div>
        </div>
      </div>
    </Wrap>
  );
}
