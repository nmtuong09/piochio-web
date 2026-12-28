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
  note: z.string().trim().max(1000),
});

/** Mã lý do lưu trong database, cùng thứ tự với `REPORT_REASONS`. */
export const REPORT_CODES = ["copyright", "wrong_knowledge", "not_for_children", "broken"] as const;
export type ReportCode = (typeof REPORT_CODES)[number];
export const REPORT_LABELS = Object.fromEntries(
  REPORT_CODES.map((code, i) => [code, REPORT_REASONS[i]]),
) as Record<ReportCode, (typeof REPORT_REASONS)[number]>;

/** Báo cáo một mục hoặc một bình luận, đúng một trong hai. */
export const reportRequest = reportSchema
  .extend({ itemId: z.uuid().optional(), commentId: z.uuid().optional() })
  .refine((body) => Boolean(body.itemId) !== Boolean(body.commentId), {
    path: ["itemId"],
    message: "Cần đúng một nội dung để báo cáo.",
  });

export const ratingSchema = z.object({
  stars: z.number({ error: "Chọn số sao." }).int().min(1, "Chọn số sao.").max(5),
  text: z.string().trim().max(500),
});

/** Có `https:`, `www.`, tên miền quen (`abc.com`), hoặc dạng `bit.ly/abc`. */
const LINK =
  /https?:|www\.|\b[\w-]+\.(com|vn|net|org|io|info|xyz|edu|app|site|online|shop|link)\b|\b[\w-]+\.[a-z]{2,10}\/\w/i;

export const commentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Thầy cô chưa viết gì.")
    .max(1000)
    .refine((text) => !LINK.test(text), "Bình luận không nhận link. Thầy cô bỏ link rồi gửi lại."),
});

export const decisionInput = z.object({
  decision: z.enum(["hidden", "kept"]),
  reason: z.string().trim().min(1, "Ghi lý do, để người trực sau hiểu.").max(1000),
});

export type ReportInput = z.infer<typeof reportSchema>;
export type RatingInput = z.infer<typeof ratingSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
