import {
  answerQuiz,
  newQuiz,
  nextQuiz,
  type Question,
  questionProblems,
} from "@piochio/game-kit/quiz";
import { describe, expect, it } from "vitest";
import data from "./questions.json";
import { legs } from "./rules.ts";

const questions = data as Question[];
const right = (i: number) => (questions[i] as Question)[2];
const wrong = (i: number) => (right(i) === 0 ? 1 : 0);

describe("đua thuyền", () => {
  it("bộ câu hỏi hợp lệ, mỗi câu đúng một đáp án", () => {
    expect(questionProblems(questions)).toEqual([]);
  });

  it("đúng thì tiến một chặng, sai thì đứng yên", () => {
    let quiz = answerQuiz(newQuiz(), questions, right(0));
    expect(legs(quiz)).toEqual({ own: 1, rival: 1 });
    quiz = answerQuiz(nextQuiz(quiz, questions), questions, wrong(1));
    expect(legs(quiz)).toEqual({ own: 1, rival: 2 });
  });
});
