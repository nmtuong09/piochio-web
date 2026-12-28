import { type Question, questionProblems } from "@piochio/game-kit/quiz";
import { describe, expect, it } from "vitest";
import data from "./questions.json";

const questions = data.questions as Question[];
const value = (fraction: string) => {
  const [top = 0, bottom = 1] = fraction.split("/").map(Number);
  return top / bottom;
};

describe("cắt bánh phân số", () => {
  it("bộ câu hỏi dùng được, câu nào cũng có một cái bánh", () => {
    expect(questionProblems(questions)).toEqual([]);
    expect(data.cakes).toHaveLength(questions.length);
  });

  it("phần bánh còn lại đúng bằng đáp án đúng, và chỉ đáp án đó", () => {
    questions.forEach(([text, choices, right], i) => {
      const [parts = 0, left = 0] = data.cakes[i] as number[];
      const equal = choices.flatMap((choice, at) =>
        Math.abs(value(choice) - left / parts) < 1e-9 ? [at] : [],
      );
      expect(equal, text).toEqual([right]);
    });
  });
});
