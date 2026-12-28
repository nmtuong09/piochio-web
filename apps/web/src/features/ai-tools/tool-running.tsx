"use client";

import { useEffect, useState } from "react";
import { Mascot } from "../../art/figures";
import { Button } from "../../ui/button";

export function ToolRunning({
  title,
  free,
  onCancel,
}: {
  title: string;
  /** Hôm nay còn được hủy mà không mất lượt. */
  free: boolean;
  onCancel: () => void;
}) {
  const [percent, setPercent] = useState(5);
  useEffect(() => {
    const timer = setInterval(() => setPercent((p) => Math.min(94, p + 22)), 600);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="dangsoan" role="status">
      <Mascot pose="vui" className="banvo" />
      <h1 tabIndex={-1} style={{ fontSize: 28 }}>
        {title}
      </h1>
      <p className="phu">Thường mất dưới một phút. Thầy cô giữ trang này mở nhé.</p>
      <div className="vach">
        <i style={{ width: `${percent}%` }} />
      </div>
      <Button variant="text" onClick={onCancel}>
        {free ? "Hủy, không mất lượt" : "Hủy, vẫn mất 1 lượt"}
      </Button>
    </div>
  );
}
