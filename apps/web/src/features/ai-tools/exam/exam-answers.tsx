"use client";

import { Editable } from "../editable";
import type { Exam } from "./exam-def";

export function ExamAnswers({
  exam,
  onSolution,
}: {
  exam: Exam;
  onSolution: (index: number, solution: string) => void;
}) {
  return (
    <div className="dapande">
      <h2>Đáp án và cách chấm</h2>
      {exam.choices.length > 0 && (
        <ol className="bangda">
          {exam.choices.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: thứ tự câu không đổi
            <li key={i}>
              {i + 1}. <b>{"ABCD"[item.answer]}</b>
            </li>
          ))}
        </ol>
      )}
      {exam.essays.map((item, i) => {
        const n = exam.choices.length + i + 1;
        return (
          <p key={n}>
            <b>Câu {n}.</b>{" "}
            <Editable
              as="span"
              label={`Đáp án câu ${n}`}
              value={item.solution}
              onChange={(solution) => onSolution(i, solution)}
            />
          </p>
        );
      })}
    </div>
  );
}
