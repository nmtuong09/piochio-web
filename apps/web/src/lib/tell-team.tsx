"use client";

import { showToast } from "@/ui/toast";

/** "Báo cho nhóm" khi ứng dụng hoặc file lỗi: một lần bấm là xong, không hỏi thêm. */
export function TellTeam({ itemId, className }: { itemId: string; className?: string }) {
  const send = async () => {
    const response = await fetch(`/api/items/${itemId}/problem`, { method: "POST" }).catch(
      () => null,
    );
    if (response?.ok) return showToast("Nhóm đã nhận được. Cảm ơn thầy cô.");
    const body = await response?.json().catch(() => null);
    showToast(body?.message ?? "Chưa gửi được. Thầy cô kiểm tra mạng rồi thử lại.");
  };
  return (
    <button type="button" className={className} onClick={send}>
      Báo cho nhóm
    </button>
  );
}
