"use client";

import { examChoices, examEssays } from "../../../mock/ai-results";
import { Editable } from "../editable";
import { AiFootnote } from "../tool-result-view";
import { ExamAnswers } from "./exam-answers";
import type { Exam } from "./exam-def";

const center = { textAlign: "center" } as const;
const LETTERS = "ABCD";
export const patch = <T,>(list: T[], index: number, change: Partial<T>) =>
  list.map((item, i) => (i === index ? { ...item, ...change } : item));

/** Trắc nghiệm 6 điểm khi có cả hai phần; chỉ một phần thì phần đó 10 điểm. */
function points({ choices, essays }: Exam) {
  const choice = choices.length && essays.length ? 6 : choices.length ? 10 : 0;
  return { choice, essay: 10 - choice };
}

export function ExamResult({ exam, onChange }: { exam: Exam; onChange: (exam: Exam) => void }) {
  const { choice, essay } = points(exam);
  const each = (essay / (exam.essays.length || 1)).toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  });
  return (
    <>
      <p className="phu nho" style={{ margin: "0 0 14px" }}>
        Bản giao diện mẫu dùng sẵn đề Toán 8, có {examChoices.length} câu trắc nghiệm và{" "}
        {examEssays.length} câu tự luận.
      </p>
      <div className="giaoan dekt">
        <p style={center} className="dam">
          {exam.heading}
        </p>
        <Editable
          as="h2"
          style={{ ...center, marginTop: 4 }}
          label="Phạm vi"
          value={exam.scope}
          onChange={(scope) => onChange({ ...exam, scope })}
        />
        <p style={center} className="phu">
          Môn {exam.subject}, lớp {exam.grade}. {exam.level}{" "}
          <span className="nhanai">AI hỗ trợ</span>
        </p>
        {exam.choices.length > 0 && <h2>Phần trắc nghiệm ({choice} điểm)</h2>}
        {exam.choices.map((item, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: thứ tự câu không đổi
          <div className="cau" key={i}>
            <p>
              <b>Câu {i + 1}.</b>{" "}
              <Editable
                as="span"
                label={`Câu ${i + 1}`}
                value={item.question}
                onChange={(question) =>
                  onChange({ ...exam, choices: patch(exam.choices, i, { question }) })
                }
              />{" "}
              <span className="mucde">{item.level}</span>
            </p>
            <ul>
              {item.options.map((option, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: bốn đáp án cố định
                <li key={j}>
                  <b>{LETTERS[j]}.</b>{" "}
                  <Editable
                    as="span"
                    label={`Câu ${i + 1}, đáp án ${LETTERS[j]}`}
                    value={option}
                    onChange={(next) => {
                      const options = item.options.map((o, k) => (k === j ? next : o));
                      onChange({ ...exam, choices: patch(exam.choices, i, { options }) });
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {exam.essays.length > 0 && <h2>Phần tự luận ({essay} điểm)</h2>}
        {exam.essays.map((item, i) => {
          const n = exam.choices.length + i + 1;
          return (
            <div className="cau" key={n}>
              <p>
                <b>Câu {n}</b> ({each} điểm)<b>.</b>{" "}
                <Editable
                  as="span"
                  label={`Câu ${n}`}
                  value={item.question}
                  onChange={(question) =>
                    onChange({ ...exam, essays: patch(exam.essays, i, { question }) })
                  }
                />{" "}
                <span className="mucde">{item.level}</span>
              </p>
            </div>
          );
        })}
        <ExamAnswers
          exam={exam}
          onSolution={(i, solution) =>
            onChange({ ...exam, essays: patch(exam.essays, i, { solution }) })
          }
        />
        <AiFootnote />
      </div>
    </>
  );
}
