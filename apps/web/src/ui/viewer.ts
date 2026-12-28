/** Người đang xem, chỉ gồm thứ đầu trang, chân trang và các công cụ cần hiện. */
export type Viewer =
  | { kind: "guest" }
  | {
      kind: "teacher";
      userId: string;
      name: string;
      creditsLeft: number;
      /** Đã xác nhận từ 18 tuổi và là giáo viên (BR-10). */
      confirmed: boolean;
      needsTerms: boolean;
    }
  | { kind: "member"; userId: string; needsTerms: boolean };
