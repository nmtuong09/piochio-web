/** Biểu mẫu của ba công cụ AI và khóa nháp trên máy. */
import { z } from "zod";

export const DRAFT_PREFIX = "piochio:draft:";
export const draftKey = (userId: string, tool: string) => `${DRAFT_PREFIX}${userId}:${tool}`;

const required = (message: string) => z.string().trim().min(1, message);
const between = (min: number, max: number, message: string) =>
  z.string().refine((v) => v.trim() !== "" && Number(v) >= min && Number(v) <= max, message);
const extra = z.string().max(10000, "Tối đa 10.000 ký tự.");

export const lessonSchema = z.object({
  mon: required("Chọn môn."),
  lop: z.string("Chọn lớp.").min(1, "Chọn lớp."),
  sach: required("Chọn bộ sách."),
  tiet: between(1, 10, "Từ 1 đến 10 tiết."),
  ten: required("Nhập tên bài."),
  nd: extra,
});

export const examSchema = z
  .object({
    mon: required("Chọn môn."),
    lop: z.string("Chọn lớp.").min(1, "Chọn lớp."),
    loai: z.string(),
    pv: required("Ghi chương, bài hoặc chủ đề cần kiểm tra."),
    tn: between(0, 40, "Từ 0 đến 40 câu."),
    tl: between(0, 10, "Từ 0 đến 10 câu."),
    muc: z.string(),
    nd: extra,
  })
  .refine((v) => !(Number(v.tn) + Number(v.tl) < 1), {
    path: ["tl"],
    message: "Đề cần ít nhất một câu.",
    // Kiểm cả khi ô khác còn thiếu, để hiện đủ lỗi một lượt.
    when: () => true,
  });

export const videoSchema = z.object({
  ten: required("Nhập tên phim."),
  nd: required("Kể nội dung phim, một hai câu cũng được.").max(3000, "Tối đa 3.000 ký tự."),
  kieu: z.string("Chọn một kiểu hình.").min(1, "Chọn một kiểu hình."),
  khung: z.string(),
  dai: z.string(),
  giong: z.string(),
  duyet: z.boolean(),
});

export const videoEditSchema = z.object({ t: required("Ghi chỗ cần sửa.") });

export type LessonValues = z.infer<typeof lessonSchema>;
export type ExamValues = z.infer<typeof examSchema>;
export type VideoValues = z.infer<typeof videoSchema>;
