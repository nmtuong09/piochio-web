/** Đầu vào, đầu ra của cửa gọi AI (kế hoạch 8.3 đến 8.7). */
import { z } from "zod";

/** `demo` là ứng dụng thử của G8.2, không đăng ký ở bản production. */
export const AI_TOOL_KEYS = ["lesson", "exam", "game-workshop", "demo"] as const;
export type AiToolKey = (typeof AI_TOOL_KEYS)[number];

export const generateInput = z.object({
  toolKey: z.enum(AI_TOOL_KEYS),
  input: z.unknown(),
  /** Gửi lại cùng khóa thì không tốn thêm lượt. */
  idempotencyKey: z.uuid(),
});
export type GenerateInput = z.infer<typeof generateInput>;

/** Trần độ dài khớp với bản tải Word (`documents.ts`). */
const text = z.string().trim().min(1).max(20_000);
const title = text.max(500);
const level = z.enum(["Nhận biết", "Thông hiểu", "Vận dụng"]);

const activity = z.object({
  goal: text,
  content: text,
  product: text,
  steps: text,
});

export const lessonOutput = z.object({
  title,
  goals: z.object({ knowledge: text, ability: text, quality: text }),
  equipment: text,
  /** Đúng bốn hoạt động: Mở đầu, Hình thành kiến thức mới, Luyện tập, Vận dụng. */
  activities: z.tuple([activity, activity, activity, activity]),
});

export const examOutput = z.object({
  choices: z.array(
    z.object({
      question: text,
      options: z.array(text).length(4),
      answer: z.number().int().min(0).max(3),
      level,
    }),
  ),
  essays: z.array(z.object({ question: text, solution: text, marking: text, level })),
});

export const demoInput = z.object({
  topic: text.max(200),
  /** Ép AI giả hỏng để thử ứng dụng trong khung. */
  mode: z.enum(["ok", "error", "slow", "bad"]).default("ok"),
});
export const demoOutput = z.object({ lines: z.array(text).min(1) });

export type LessonOutput = z.infer<typeof lessonOutput>;
export type ExamOutput = z.infer<typeof examOutput>;

export type Credits = {
  left: number;
  total: number;
  resetAt: string;
  /** Số lần hủy còn lại hôm nay mà không mất lượt. */
  freeCancels: number;
};
