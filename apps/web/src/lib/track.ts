/**
 * Một chỗ duy nhất gửi sự kiện đo (FR-QT-03). Chỉ gửi mã mục, mã bài, kênh: không tên, không email.
 * Công cụ đo chỉ nạp khi có `ANALYTICS_ID`; không có thì chỉ in ra khi chạy trên máy.
 */
export type TrackEvent = {
  blog_read: { post_id: string };
  sign_up: Record<string, never>;
  comment_create: { post_id: string };
  item_try: { item_id: string };
  item_download: { item_id: string };
  blog_open_item: { post_id: string; item_id: string };
  share: ({ post_id: string } | { item_id: string }) & { channel: "link" | "facebook" | "zalo" };
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/** Chuyển trang trong web không tải lại, nên phải báo lại địa chỉ, bỏ phần sau dấu "?". */
export function setPage() {
  window.gtag?.("set", {
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer.split("?")[0],
  });
}

export function track<K extends keyof TrackEvent>(name: K, params: TrackEvent[K]) {
  if (typeof window === "undefined") return;
  if (window.gtag) {
    setPage();
    return window.gtag("event", name, params);
  }
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (local) console.info("[đo]", name, JSON.stringify(params));
}
