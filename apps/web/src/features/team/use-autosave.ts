"use client";

import { useEffect, useRef } from "react";
import { showToast } from "@/ui/toast";

export type AutosaveResult = "saved" | { message: string; retry: boolean };

/**
 * Mỗi 10 giây, nếu giá trị đã đổi thì lưu nháp. Lỗi mạng thì lần sau gửi lại, chỉ báo lần đầu;
 * bị từ chối thì đợi giá trị đổi rồi mới gửi.
 */
export function useAutosave<T>(
  enabled: boolean,
  read: () => T,
  save: (values: T) => Promise<AutosaveResult>,
) {
  const latest = useRef({ read, save });
  latest.current = { read, save };
  const saved = useRef<string | null>(null);
  saved.current ??= JSON.stringify(read());
  useEffect(() => {
    if (!enabled) return;
    let busy = false;
    let warned = false;
    const tick = async () => {
      const values = latest.current.read();
      const text = JSON.stringify(values);
      const before = saved.current;
      if (busy || text === before) return;
      busy = true;
      try {
        const result = await latest.current.save(values);
        const failed = result !== "saved";
        if (failed && !warned) showToast(result.message);
        if (!failed && warned) showToast("Đã tự lưu lại được");
        warned = failed && result.retry;
        // Nút bấm lưu trong lúc chờ thì giữ mốc của nút bấm.
        if (!warned && saved.current === before) saved.current = text;
      } finally {
        busy = false;
      }
    };
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, [enabled]);
  /** Gọi sau khi biểu mẫu được lưu bằng nút bấm. */
  return (values: T) => {
    saved.current = JSON.stringify(values);
  };
}
