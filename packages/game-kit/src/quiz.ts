// Luật câu hỏi trắc nghiệm, hàm thuần.

/** [câu hỏi, các lựa chọn, số thứ tự đáp án đúng, cách làm] */
export type Question = [text: string, choices: string[], right: number, explain: string];

export interface Quiz {
  readonly index: number;
  readonly score: number;
  readonly picked: number | null;
  readonly done: boolean;
}

export const newQuiz = (): Quiz => ({ index: 0, score: 0, picked: null, done: false });

/** Trả lời câu hiện tại. Đã trả lời rồi thì bỏ qua. */
export function answerQuiz(quiz: Quiz, questions: readonly Question[], choice: number): Quiz {
  const question = questions[quiz.index];
  if (quiz.done || quiz.picked !== null || !question || !question[1][choice]) return quiz;
  return { ...quiz, picked: choice, score: quiz.score + (choice === question[2] ? 1 : 0) };
}

export function nextQuiz(quiz: Quiz, questions: readonly Question[]): Quiz {
  if (quiz.done || quiz.picked === null) return quiz;
  if (quiz.index + 1 >= questions.length) return { ...quiz, done: true };
  return { ...quiz, index: quiz.index + 1, picked: null };
}

/** Số câu đã trả lời. */
export const answeredCount = (quiz: Quiz) => quiz.index + (quiz.picked === null ? 0 : 1);

/** Lỗi của bộ câu hỏi; mảng rỗng là dùng được. */
export function questionProblems(questions: readonly Question[]): string[] {
  if (!questions.length) return ["Không có câu hỏi."];
  return questions.flatMap(([text, choices, right, explain], i) => {
    const at = `Câu ${i + 1}`;
    return [
      !text.trim() && `${at}: thiếu câu hỏi`,
      (choices.length < 2 || choices.length > 4) && `${at}: cần 2 đến 4 lựa chọn`,
      new Set(choices).size !== choices.length && `${at}: lựa chọn bị trùng`,
      !(Number.isInteger(right) && right >= 0 && right < choices.length) &&
        `${at}: đáp án đúng ngoài danh sách`,
      !explain.trim() && `${at}: thiếu cách làm`,
    ].filter((problem) => typeof problem === "string");
  });
}
