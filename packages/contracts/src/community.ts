/** Đánh giá, bình luận, báo cáo: dùng chung cho biểu mẫu và máy chủ. */
import { z } from "zod";

export const REPORT_REASONS = [
  "Vi phạm bản quyền",
  "Sai kiến thức",
  "Không phù hợp với trẻ em",
  "Không chạy được",
] as const;

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS, { error: "Chọn một lý do." }),
  note: z.string().trim(),
});

export const ratingSchema = z.object({
  stars: z.number({ error: "Chọn số sao." }).int().min(1, "Chọn số sao.").max(5),
  text: z.string().trim().max(500),
});

const LINK = /https?:|www\.|\b[\w-]+\.(com|vn|net|org|io|info|xyz|edu)\b/i;

export const commentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Thầy cô chưa viết gì.")
    .max(1000)
    .refine((text) => !LINK.test(text), "Bình luận không nhận link. Thầy cô bỏ link rồi gửi lại."),
});

export type ReportInput = z.infer<typeof reportSchema>;
export type RatingInput = z.infer<typeof ratingSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
