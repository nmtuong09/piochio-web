import type { VideoJobView } from "@piochio/contracts";
import { Mascot } from "@/art/figures";
import { Button } from "@/ui/button";

const STEPS = ["Viết phân cảnh", "Vẽ hình", "Thu lời đọc, làm nhạc", "Dựng phim"];
// Bước đang làm theo trạng thái máy chủ báo về.
const AT = { storyboarding: 0, rendering: 1, revising: 1 } as Record<string, number>;

export function VideoMaking({ job, onStop }: { job: VideoJobView; onStop: () => void }) {
  const at = AT[job.status] ?? 0;
  return (
    <div className="dangsoan" role="status">
      <Mascot pose="vui" className="banvo" />
      <h1 tabIndex={-1} style={{ fontSize: 32 }}>
        {job.status === "revising" ? "Đang sửa phim" : "Đang làm phim"}
      </h1>
      <p className="phu">
        {job.title}. Mất khoảng 30 đến 60 phút. Thầy cô đóng trang được, phim xong sẽ nằm ở Tài
        khoản.
      </p>
      <ol className="tiendo">
        {STEPS.map((step, i) => (
          <li key={step} className={i < at ? "roi" : i === at ? "dang" : ""}>
            {step}
            <span>{i < at ? "Xong" : i === at ? "Đang làm" : "Chờ"}</span>
          </li>
        ))}
      </ol>
      {job.status !== "revising" && (
        <div className="hang" style={{ justifyContent: "center" }}>
          <Button variant="text" onClick={onStop}>
            {job.stopCosts ? "Dừng lại, mất lượt phim tuần này" : "Dừng lại"}
          </Button>
        </div>
      )}
    </div>
  );
}
