import { Mascot } from "@/art/figures";
import { Button } from "@/ui/button";

const STEPS = ["Viết phân cảnh", "Vẽ hình", "Thu lời đọc, làm nhạc", "Dựng phim"];

export function VideoMaking({
  title,
  onDone,
  onStop,
}: {
  title: string;
  onDone: () => void;
  onStop: () => void;
}) {
  return (
    <div className="dangsoan" role="status">
      <Mascot pose="vui" className="banvo" />
      <h1 tabIndex={-1} style={{ fontSize: 32 }}>
        Đang làm phim
      </h1>
      <p className="phu">
        {title}. Mất khoảng 30 đến 60 phút. Thầy cô đóng trang được, phim xong sẽ nằm ở Tài khoản.
      </p>
      <ol className="tiendo">
        {STEPS.map((step, i) => (
          <li key={step} className={["roi", "dang"][i] ?? ""}>
            {step}
            <span>{["Xong", "Đang làm"][i] ?? "Chờ"}</span>
          </li>
        ))}
      </ol>
      <div className="hang" style={{ justifyContent: "center" }}>
        <Button variant="outline" onClick={onDone}>
          Xem mẫu khi phim xong
        </Button>
        <Button variant="text" onClick={onStop}>
          Dừng lại
        </Button>
      </div>
    </div>
  );
}
