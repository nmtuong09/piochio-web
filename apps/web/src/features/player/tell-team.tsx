"use client";

import { showToast } from "@/ui/toast";

/** "Báo cho nhóm" trong trình chơi: một lần bấm là xong, không hỏi thêm. */
export function TellTeam({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => showToast("Nhóm đã nhận được. Cảm ơn thầy cô.")}
    >
      Báo cho nhóm
    </button>
  );
}
