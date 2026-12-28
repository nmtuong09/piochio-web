"use client";

import { Editable } from "../editable";
import type { Exam } from "./exam-def";

export function ExamAnswers({
  exam,
  onAnswer,
  onEssay,
}: {
  exam: Exam;
  onAnswer: (index: number, answer: number) => void;
  onEssay: (index: number, change: { solution?: string; marking?: string }) => void;
}) {
  return (
    <div className="dapande">
      <h2>Đáp án và cách chấm</h2>
      {exam.choices.length > 0 && (
        <ol className="bangda">
          {exam.choices.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: thứ tự câu không đổi
            <li key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {i + 1}.
              <select
                aria-label={`Đáp án đúng câu ${i + 1}`}
                value={item.answer}
                onChange={(event) => onAnswer(i, Number(event.target.value))}
              >
                {[..."ABCD"].map((letter, value) => (
                  <option key={letter} value={value}>
                    {letter}
                  </option>
                ))}
              </select>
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
              onChange={(solution) => onEssay(i, { solution })}
            />
            <br />
            <b>Cách chấm:</b>{" "}
            <Editable
              as="span"
              label={`Cách chấm câu ${n}`}
              value={item.marking}
              onChange={(marking) => onEssay(i, { marking })}
            />
          </p>
        );
      })}
    </div>
  );
}
