"use client";

import { useEffect, useRef } from "react";

/** Mỗi 10 giây, nếu giá trị đã đổi thì lưu nháp. */
export function useAutosave<T>(enabled: boolean, read: () => T, save: (values: T) => void) {
  const latest = useRef({ read, save });
  latest.current = { read, save };
  const saved = useRef<string | null>(null);
  saved.current ??= JSON.stringify(read());
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      const values = latest.current.read();
      const text = JSON.stringify(values);
      if (text === saved.current) return;
      saved.current = text;
      latest.current.save(values);
    }, 10_000);
    return () => clearInterval(timer);
  }, [enabled]);
  /** Gọi sau khi biểu mẫu được lưu bằng nút bấm. */
  return (values: T) => {
    saved.current = JSON.stringify(values);
  };
}
