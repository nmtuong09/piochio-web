"use client";

import { useSyncExternalStore } from "react";

// Trang chi tiết và trình chơi ghi "1" khi thầy cô dùng mục; nghe cả click để bắt lần ghi ngay tại trang.
function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  window.addEventListener("click", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("click", changed);
  };
}

export function useHasUsed(slug: string) {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(`piochio:used:${slug}`) === "1",
    () => false,
  );
}
