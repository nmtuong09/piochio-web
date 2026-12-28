/** Biểu mẫu của ba công cụ AI và khóa nháp trên máy. */
import { z } from "zod";

export const DRAFT_PREFIX = "piochio:draft:";
export const draftKey = (userId: string, tool: string) => `${DRAFT_PREFIX}${userId}:${tool}`;

const required = (message: string, max = 200) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(max, `Tối đa ${max.toLocaleString("vi-VN")} ký tự.`);
/** Số nguyên gõ trong ô nhập. */
const between = (min: number, max: number, message: string) =>
  z.string().refine((v) => /^\s*\d+\s*$/.test(v) && Number(v) >= min && Number(v) <= max, message);
const choice = z.string().max(60);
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
    loai: choice,
    pv: required("Ghi chương, bài hoặc chủ đề cần kiểm tra.", 500),
    tn: between(0, 40, "Từ 0 đến 40 câu."),
    tl: between(0, 10, "Từ 0 đến 10 câu."),
    muc: choice,
    nd: extra,
  })
  .refine((v) => !(Number(v.tn) + Number(v.tl) < 1), {
    path: ["tl"],
    message: "Đề cần ít nhất một câu.",
    // Kiểm cả khi ô khác còn thiếu, để hiện đủ lỗi một lượt.
    when: () => true,
  });

export const videoSchema = z.object({
  ten: required("Nhập tên phim.", 80),
  nd: required("Kể nội dung phim, một hai câu cũng được.", 3000),
  kieu: z.string("Chọn một kiểu hình.").min(1, "Chọn một kiểu hình.").max(60),
  khung: choice,
  dai: choice,
  giong: choice,
  duyet: z.boolean(),
});

export const videoEditSchema = z.object({ t: required("Ghi chỗ cần sửa.", 1000) });

export type LessonValues = z.infer<typeof lessonSchema>;
export type ExamValues = z.infer<typeof examSchema>;
export type VideoValues = z.infer<typeof videoSchema>;
