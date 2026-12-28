import type { ReactNode } from "react";
import { Mascot } from "@/art/figures";

/** Khung "Ứng dụng chưa mở được". */
export function LoadError({ retry, report }: { retry: ReactNode; report: ReactNode }) {
  return (
    <div className="san">
      <div style={{ textAlign: "center" }} role="alert">
        <div style={{ maxWidth: 180, margin: "0 auto 10px" }}>
          <Mascot />
        </div>
        <h2>Ứng dụng chưa mở được</h2>
        <p style={{ margin: "8px 0 20px" }}>Thầy cô thử lại, hoặc báo cho nhóm.</p>
        <div className="hang" style={{ justifyContent: "center" }}>
          {retry}
          {report}
        </div>
      </div>
    </div>
  );
}
