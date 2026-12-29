/** Trộn mã đề: đảo thứ tự câu trắc nghiệm và đáp án. Tự luận giữ nguyên thứ tự. */
import { z } from "zod";
import { type ExamDoc, examDocSchema } from "./documents.ts";

export const MIX_CODES = { min: 2, max: 8 };
export const mixSchema = z.object({
  exam: examDocSchema,
  codes: z.number().int().min(MIX_CODES.min).max(MIX_CODES.max),
  shuffleOptions: z.boolean(),
});

/** Đáp án kiểu "Cả A và B", "Tất cả đều đúng" dựa vào chỗ đứng nên câu đó không đảo đáp án. */
const POSITIONAL =
  /đều (đúng|sai)|(^|\s)cả (a|b|c|d|hai|ba)(\s|$)|[ABCD] (và|hoặc) [ABCD](\s|\.|$)/iu;
export const keepsOptionOrder = (options: string[]) => options.some((one) => POSITIONAL.test(one));

/** Số giả ngẫu nhiên theo hạt giống: cùng một đề thì tải lại vẫn ra đúng bộ mã đã in. */
function random(seed: string) {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(list: T[], next: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export type MixedExam = { code: string; choices: ExamDoc["choices"] };

/** Mã 101, 102, ... Đáp án đúng đi theo phương án của nó. */
export function mixExam(exam: ExamDoc, codes: number, shuffleOptions: boolean): MixedExam[] {
  const next = random(JSON.stringify([exam.choices, shuffleOptions]));
  const used = new Set<string>();
  return Array.from({ length: codes }, (_, n) => {
    let order = shuffled(
      exam.choices.map((_, i) => i),
      next,
    );
    // Đề ít câu dễ trộn ra trùng thứ tự: thử lại vài lần.
    for (let tries = 0; tries < 20 && used.has(order.join()); tries += 1) {
      order = shuffled(order, next);
    }
    used.add(order.join());
    const choices = order.map((i) => {
      const item = exam.choices[i] as ExamDoc["choices"][number];
      if (!shuffleOptions || keepsOptionOrder(item.options)) return item;
      const places = shuffled([0, 1, 2, 3], next);
      return {
        ...item,
        options: places.map((from) => item.options[from] ?? ""),
        answer: places.indexOf(item.answer),
      };
    });
    return { code: String(101 + n), choices };
  });
}
