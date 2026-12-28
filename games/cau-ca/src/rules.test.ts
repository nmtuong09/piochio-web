import { type Question, questionProblems } from "@piochio/game-kit/quiz";
import { describe, expect, it } from "vitest";
import data from "./questions.json";
import { rimeOf } from "./rules.ts";

const questions = data.questions as Question[];

describe("câu cá ghép vần", () => {
  it("tách vần bỏ phụ âm đầu và dấu thanh, giữ dấu của chữ", () => {
    expect(["bóng", "máy", "nghiêng", "tối", "mưa", "quà"].map(rimeOf)).toEqual([
      "ong",
      "ay",
      "iêng",
      "ôi",
      "ưa",
      "a",
    ]);
  });

  it("mỗi câu bốn con cá, đúng một con mang vần đang hỏi", () => {
    expect(questionProblems(questions)).toEqual([]);
    expect(data.rimes).toHaveLength(questions.length);
    questions.forEach(([text, choices, right], i) => {
      expect(text).toContain(`"${data.rimes[i]}"`);
      expect(choices).toHaveLength(4);
      const matches = choices.flatMap((word, at) => (rimeOf(word) === data.rimes[i] ? [at] : []));
      expect(matches, text).toEqual([right]);
    });
  });
});
