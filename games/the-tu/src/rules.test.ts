import { type Question, questionProblems } from "@piochio/game-kit/quiz";
import { describe, expect, it } from "vitest";
import data from "./questions.json";

const questions = data.questions as Question[];
/** Từ tiếng Anh và tên tiếng Việt của từng loại quả trong cảnh. */
const WORDS: Record<string, [english: string, vietnamese: string]> = {
  apple: ["apple", "táo"],
  banana: ["banana", "chuối"],
  orange: ["orange", "cam"],
  lemon: ["lemon", "chanh"],
  grapes: ["grapes", "nho"],
  strawberry: ["strawberry", "dâu tây"],
  watermelon: ["watermelon", "dưa hấu"],
};
/** Đáp án đúng cũ của bản chơi thử: "grape" là một quả nho, "grapes" là chùm. */
const SAME: Record<string, string> = { grape: "grapes" };

describe("thẻ từ trái cây", () => {
  it("bảy loại quả, mỗi quả một câu", () => {
    expect(questionProblems(questions)).toEqual([]);
    expect([...data.fruits].sort()).toEqual(Object.keys(WORDS).sort());
    expect(data.fruits).toHaveLength(questions.length);
  });

  it("đáp án đúng khớp với quả đang hiện, và chỉ một lựa chọn là từ đó", () => {
    questions.forEach(([text, choices, right], i) => {
      const [english, vietnamese] = WORDS[data.fruits[i] as string] as [string, string];
      expect(text.toLowerCase()).toContain(vietnamese);
      const matches = choices.flatMap((word, at) => ((SAME[word] ?? word) === english ? [at] : []));
      expect(matches, text).toEqual([right]);
    });
  });
});
