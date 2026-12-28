import { describe, expect, it } from "vitest";
import {
  answeredCount,
  answerQuiz,
  newQuiz,
  nextQuiz,
  type Question,
  questionProblems,
} from "./quiz.ts";

const questions: Question[] = [
  ["1 + 1?", ["1", "2"], 1, "Đếm."],
  ["2 + 2?", ["4", "5"], 0, "Đếm."],
];

describe("câu hỏi trắc nghiệm", () => {
  it("chỉ tính một lần trả lời cho mỗi câu", () => {
    const once = answerQuiz(newQuiz(), questions, 1);
    expect(once).toMatchObject({ score: 1, picked: 1 });
    expect(answerQuiz(once, questions, 0)).toBe(once);
  });

  it("chưa trả lời thì không sang câu, trả lời hết thì xong", () => {
    let quiz = newQuiz();
    expect(nextQuiz(quiz, questions)).toBe(quiz);
    quiz = nextQuiz(answerQuiz(quiz, questions, 0), questions);
    expect(quiz).toMatchObject({ index: 1, score: 0, picked: null });
    quiz = nextQuiz(answerQuiz(quiz, questions, 0), questions);
    expect(quiz).toMatchObject({ done: true, score: 1 });
    expect(answeredCount(quiz)).toBe(2);
  });

  it("bỏ qua lựa chọn không có", () => {
    const quiz = newQuiz();
    expect(answerQuiz(quiz, questions, 7)).toBe(quiz);
  });

  it("báo lỗi bộ câu hỏi sai", () => {
    expect(questionProblems(questions)).toEqual([]);
    expect(questionProblems([["?", ["a", "a"], 2, ""]])).toHaveLength(3);
    expect(questionProblems([])).toHaveLength(1);
  });
});
