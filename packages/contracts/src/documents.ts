/** Bản soạn đã sửa trên trang, gửi lên để xuất Word (kế hoạch 8.6, 8.7). */
import { z } from "zod";

const line = z.string().max(500);
const block = z.string().max(20_000);
const level = z.string().max(40);
/** Bản giáo viên tự soạn, không qua AI: không gắn lời nhắc "có AI hỗ trợ". */
const manual = z.boolean().optional();

export const lessonDocSchema = z.object({
  manual,
  title: line,
  subject: line,
  grade: line,
  periods: line,
  /** Từng cặp tên mục tiêu và nội dung. */
  goals: z.array(z.tuple([line, block])).max(6),
  equipment: block,
  /** Mỗi hoạt động: tên, mục tiêu, nội dung, sản phẩm, tổ chức thực hiện. */
  activities: z.array(z.array(block).length(5)).max(8),
});

export const examDocSchema = z.object({
  manual,
  heading: line,
  scope: block,
  subject: line,
  grade: line,
  level: line,
  choices: z
    .array(
      z.object({
        question: block,
        options: z.array(block).length(4),
        answer: z.number().int().min(0).max(3),
        level,
      }),
    )
    .max(40),
  essays: z.array(z.object({ question: block, solution: block, marking: block, level })).max(10),
});

/** Kế hoạch hoạt động mầm non, giáo viên tự soạn. */
export const preschoolDocSchema = z.object({
  title: line,
  area: line,
  age: line,
  minutes: line,
  knowledge: block,
  skills: block,
  attitude: block,
  preparation: block,
  opening: block,
  main: block,
  closing: block,
});
export type PreschoolDoc = z.infer<typeof preschoolDocSchema>;

/** Bản soạn lưu trong tài khoản. */
export const savedDocSchema = z.discriminatedUnion("tool", [
  z.object({ tool: z.literal("lesson"), content: lessonDocSchema }),
  z.object({ tool: z.literal("exam"), content: examDocSchema }),
  z.object({ tool: z.literal("preschool"), content: preschoolDocSchema }),
]);
export const DOCUMENT_LIMIT = 100;
export type SavedDocInput = z.infer<typeof savedDocSchema>;
export type DocumentTool = SavedDocInput["tool"];

export type LessonDoc = z.infer<typeof lessonDocSchema>;
export type ExamDoc = z.infer<typeof examDocSchema>;

/** Chia `total` điểm cho `count` câu, làm tròn 2 số lẻ; câu cuối nhận phần dư. */
function split(total: number, count: number): number[] {
  if (count === 0) return [];
  const cents = total * 100;
  const each = Math.floor(cents / count);
  return Array.from({ length: count }, (_, i) =>
    i === count - 1 ? (cents - each * (count - 1)) / 100 : each / 100,
  );
}

/** Trắc nghiệm 6, tự luận 4; chỉ một phần thì phần đó 10. Tổng luôn đúng 10. */
export function examPoints(choiceCount: number, essayCount: number) {
  const choice = choiceCount && essayCount ? 6 : choiceCount ? 10 : 0;
  const essay = essayCount ? 10 - choice : 0;
  return {
    choice,
    essay,
    choices: split(choice, choiceCount),
    essays: split(essay, essayCount),
  };
}

export const formatPoints = (value: number) =>
  value.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

export const AI_NOTE = "Nội dung có AI hỗ trợ. Giáo viên kiểm tra lại trước khi dùng.";
