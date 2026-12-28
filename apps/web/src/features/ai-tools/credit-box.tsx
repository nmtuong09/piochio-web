import { WEEKLY_CREDITS } from "../../mock/ai-results";

/** Khối số lượt AI của tuần, dùng cạnh biểu mẫu và ở trang Tài khoản. */
export function CreditBox({ credits }: { credits: number }) {
  return (
    <div className="luot">
      <p className="dam">
        Còn {credits} trên {WEEKLY_CREDITS} lượt AI tuần này
      </p>
      <div className="cham" aria-hidden="true">
        {Array.from({ length: WEEKLY_CREDITS }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: các chấm giống nhau
          <i key={i} className={i < credits ? "c" : ""} />
        ))}
      </div>
      <p className="phu nho">
        Có lượt mới vào thứ Hai, 04/01/2027. Mở mẫu, sửa bài và tải Word không mất lượt.
      </p>
    </div>
  );
}
