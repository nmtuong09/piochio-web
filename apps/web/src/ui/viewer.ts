/** Người đang xem, chỉ gồm thứ đầu trang và chân trang cần hiện. */
export type Viewer =
  { kind: "guest" } | { kind: "teacher"; name: string; creditsLeft: number } | { kind: "member" };
