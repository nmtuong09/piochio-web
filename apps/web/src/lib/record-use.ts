/** Gọi ở trình duyệt khi thầy cô bấm Dùng thử, Tải về hoặc thẻ thí nghiệm. */

import { track } from "./track";

/** Ghi trên máy là đã chơi hoặc tải mục này, để mở nút viết đánh giá. */
export function markUsed(slug: string) {
  try {
    localStorage.setItem(`piochio:used:${slug}`, "1");
  } catch {
    // Trình duyệt chặn bộ nhớ: chỉ mất việc nhớ, trang vẫn dùng được.
  }
}

let last: Promise<unknown> = Promise.resolve();

/**
 * Đếm lượt ở máy chủ. Lỗi ở bước đếm không được cản giáo viên dùng.
 * Gửi lần lượt: trình duyệt mới nhận mã ở câu trả lời đầu, gửi cùng lúc thì mỗi lần một mã
 * và bấm nhanh sẽ bị đếm nhiều lượt (BR-09).
 */
export function recordUse(
  item: { id: string; slug: string },
  event: "item_try" | "item_download" = "item_try",
) {
  track(event, { item_id: item.id });
  markUsed(item.slug);
  const send = () =>
    fetch(`/api/items/${item.id}/use`, {
      method: "POST",
      keepalive: true,
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  last = last.then(send);
}
