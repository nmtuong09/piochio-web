/** Gọi ở trình duyệt khi thầy cô bấm Dùng thử, Tải về hoặc thẻ thí nghiệm. */

/** Ghi trên máy là đã chơi hoặc tải mục này, để mở nút viết đánh giá. */
export function markUsed(slug: string) {
  try {
    localStorage.setItem(`piochio:used:${slug}`, "1");
  } catch {
    // Trình duyệt chặn bộ nhớ: chỉ mất việc nhớ, trang vẫn dùng được.
  }
}

/** Đếm lượt ở máy chủ. Lỗi ở bước đếm không được cản giáo viên dùng. */
export function recordUse(item: { id: string; slug: string }) {
  markUsed(item.slug);
  fetch(`/api/items/${item.id}/use`, { method: "POST", keepalive: true }).catch(() => {});
}
