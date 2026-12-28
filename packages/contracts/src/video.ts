/** Phim ngắn: phân cảnh và dạng phim trả cho trang (kế hoạch 8.3, FR-PH-01, 02). */
import { z } from "zod";

export const scene = z.object({
  name: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(1000),
  time: z.string().max(20),
});
export const storyboard = z.array(scene).min(1).max(12);
export const approveInput = z.object({ scenes: storyboard });

export type Scene = z.infer<typeof scene>;

export const VIDEO_STATUSES = [
  "storyboarding",
  "waiting_review",
  "rendering",
  "revising",
  "done",
  "failed",
  "cancelled",
] as const;
export type VideoStatus = (typeof VIDEO_STATUSES)[number];

/** Đang chờ máy làm, trang cần hỏi lại. */
export const isWorking = (status: VideoStatus) =>
  status === "storyboarding" || status === "rendering" || status === "revising";

export type VideoJobView = {
  id: string;
  title: string;
  length: string;
  status: VideoStatus;
  scenes: Scene[];
  revised: boolean;
  /** Lần nhờ sửa gần nhất không làm được, phim cũ còn nguyên. */
  reviseFailed: boolean;
  /** Dừng lúc này thì mất lượt phim của tuần. */
  stopCosts: boolean;
  createdAt: string;
  expiresAt: string | null;
};
