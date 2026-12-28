/** Ghi trên máy là thầy cô đã chơi hoặc tải mục này, để mở nút viết đánh giá. */
export function markUsed(slug: string) {
  try {
    localStorage.setItem(`piochio:used:${slug}`, "1");
  } catch {
    // Trình duyệt chặn bộ nhớ: chỉ mất việc nhớ, trang vẫn dùng được.
  }
}
