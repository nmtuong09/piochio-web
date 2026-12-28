/** Tài khoản giáo viên và danh sách phim giả. */
export const mockAccount = { name: "Cô Hạnh [mẫu]", email: "co.hanh@example.com" };

export type Film = {
  id: string;
  title: string;
  length: string;
  requestedAt: string;
  status: "making" | "done";
  /** Số ngày còn giữ trước khi xóa, chỉ có khi phim đã xong. */
  daysLeft?: number;
};

export const mockFilms: Film[] = [
  {
    id: "3",
    title: "Vòng đi của giọt nước",
    length: "45 giây",
    requestedAt: "2026-12-28",
    status: "making",
  },
  {
    id: "2",
    title: "Vì sao có ngày và đêm",
    length: "1 phút",
    requestedAt: "2026-12-14",
    status: "done",
    daysLeft: 16,
  },
  {
    id: "1",
    title: "Sự tích bánh chưng",
    length: "2 phút",
    requestedAt: "2026-12-01",
    status: "done",
    daysLeft: 3,
  },
];
