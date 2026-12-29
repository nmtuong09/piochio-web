import { expect, test } from "vitest";
import type { ExamDoc } from "./documents.ts";
import { keepsOptionOrder, mixExam } from "./mix.ts";

const question = (n: number) => ({
  question: `Câu gốc ${n}`,
  options: [`đúng ${n}`, `sai ${n}a`, `sai ${n}b`, `sai ${n}c`],
  answer: 0,
  level: "Nhận biết",
});
const exam: ExamDoc = {
  heading: "ĐỀ",
  scope: "",
  subject: "Toán",
  grade: "8",
  level: "Cân bằng",
  choices: [1, 2, 3, 4, 5, 6].map(question),
  essays: [],
};

test("mỗi mã đủ câu, đáp án đúng đi theo phương án", () => {
  const mixed = mixExam(exam, 4, true);
  expect(mixed.map((one) => one.code)).toEqual(["101", "102", "103", "104"]);
  for (const one of mixed) {
    expect(one.choices.map((c) => c.question).sort()).toEqual(exam.choices.map((c) => c.question));
    for (const c of one.choices) expect(c.options[c.answer]).toMatch(/^đúng/);
  }
  expect(new Set(mixed.map((one) => one.choices.map((c) => c.question).join())).size).toBe(4);
});

test("cùng một đề thì trộn lại ra đúng bộ cũ", () => {
  expect(mixExam(exam, 3, true)).toEqual(mixExam(structuredClone(exam), 3, true));
});

test("không đảo đáp án khi được dặn giữ, hoặc đáp án dựa vào chỗ đứng", () => {
  for (const c of mixExam(exam, 2, false)[0]?.choices ?? []) expect(c.answer).toBe(0);
  expect(keepsOptionOrder(["1", "2", "Cả A và B", "4"])).toBe(true);
  expect(keepsOptionOrder(["1", "2", "3", "Tất cả đều đúng"])).toBe(true);
  expect(keepsOptionOrder(["x² + 1", "cả lớp", "3", "4"])).toBe(false);
});

test("đề hai câu vẫn trộn được dù không đủ thứ tự khác nhau", () => {
  const short = { ...exam, choices: exam.choices.slice(0, 2) };
  expect(mixExam(short, 8, true)).toHaveLength(8);
});
