import { WEEK_RESET_AT, WEEKLY_CREDITS } from "../../mock/ai-results";

/** Khối số lượt AI của tuần, dùng cạnh biểu mẫu và ở trang Tài khoản. */
export function CreditBox({
  credits,
  total = WEEKLY_CREDITS,
  resetAt = WEEK_RESET_AT,
}: {
  credits: number;
  total?: number;
  /** Lúc có lượt mới. */
  resetAt?: string;
}) {
  const date = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(resetAt));
  return (
    <div className="luot">
      <p className="dam">
        Còn {credits} trên {total} lượt AI tuần này
      </p>
      <div className="cham" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: các chấm giống nhau
          <i key={i} className={i < credits ? "c" : ""} />
        ))}
      </div>
      <p className="phu nho">
        Có lượt mới vào thứ Hai, {date}. Mở mẫu, sửa bài và tải Word không mất lượt.
      </p>
    </div>
  );
}
