"use client";

import { examPoints, formatPoints } from "@piochio/contracts";
import { useState } from "react";
import { Button } from "../../../ui/button";
import { Dialog } from "../../../ui/dialog";
import { Editable } from "../editable";
import { AiFootnote } from "../tool-result-view";
import { ExamAnswers } from "./exam-answers";
import { blankChoice, blankEssay, type Exam } from "./exam-def";

const center = { textAlign: "center" } as const;
const LETTERS = "ABCD";
const LEVELS = ["Nhận biết", "Thông hiểu", "Vận dụng", "Vận dụng cao"];
export const patch = <T,>(list: T[], index: number, change: Partial<T>) =>
  list.map((item, i) => (i === index ? { ...item, ...change } : item));

/** Mức độ của câu: chọn được, kể cả mức lạ do AI trả về. */
function Level({
  n,
  value,
  onChange,
}: {
  n: number;
  value: string;
  onChange: (level: string) => void;
}) {
  return (
    <select
      className="mucde"
      aria-label={`Mức độ câu ${n}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {[...new Set([...LEVELS, value])].map((level) => (
        <option key={level}>{level}</option>
      ))}
    </select>
  );
}

export function ExamResult({ exam, onChange }: { exam: Exam; onChange: (exam: Exam) => void }) {
  const points = examPoints(exam.choices.length, exam.essays.length);
  // Ô sửa giữ chữ lúc dựng, nên bớt câu thì phải dựng lại các ô.
  const [revision, setRevision] = useState(0);
  const [removing, setRemoving] = useState<{ part: "choices" | "essays"; index: number }>();
  const drop = (part: "choices" | "essays", index: number) => {
    setRemoving(undefined);
    setRevision((now) => now + 1);
    onChange({ ...exam, [part]: exam[part].filter((_, i) => i !== index) });
  };
  /** Câu còn trống thì bỏ luôn, câu đã có chữ thì hỏi lại. */
  const remove = (part: "choices" | "essays", index: number) =>
    exam[part][index]?.question.trim() ? setRemoving({ part, index }) : drop(part, index);
  const removeButton = (part: "choices" | "essays", index: number, n: number) => (
    <Button variant="text" onClick={() => remove(part, index)}>
      Xóa câu {n}
    </Button>
  );
  return (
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
        {!exam.manual && <span className="nhanai">AI hỗ trợ</span>}
      </p>
      {exam.choices.length > 0 && <h2>Phần trắc nghiệm ({formatPoints(points.choice)} điểm)</h2>}
      {exam.choices.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: khóa đổi theo lần bớt câu
        <div className="cau" key={`${revision}-${i}`}>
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
            <Level
              n={i + 1}
              value={item.level}
              onChange={(level) =>
                onChange({ ...exam, choices: patch(exam.choices, i, { level }) })
              }
            />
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
          {removeButton("choices", i, i + 1)}
        </div>
      ))}
      {exam.choices.length < 40 && (
        <Button
          variant="outline"
          onClick={() => onChange({ ...exam, choices: [...exam.choices, blankChoice()] })}
        >
          Thêm câu trắc nghiệm
        </Button>
      )}
      {exam.essays.length > 0 && <h2>Phần tự luận ({formatPoints(points.essay)} điểm)</h2>}
      {exam.essays.map((item, i) => {
        const n = exam.choices.length + i + 1;
        return (
          <div className="cau" key={`${revision}-${n}`}>
            <p>
              <b>Câu {n}</b> ({formatPoints(points.essays[i] ?? 0)} điểm)<b>.</b>{" "}
              <Editable
                as="span"
                label={`Câu ${n}`}
                value={item.question}
                onChange={(question) =>
                  onChange({ ...exam, essays: patch(exam.essays, i, { question }) })
                }
              />{" "}
              <Level
                n={n}
                value={item.level}
                onChange={(level) =>
                  onChange({ ...exam, essays: patch(exam.essays, i, { level }) })
                }
              />
            </p>
            {removeButton("essays", i, n)}
          </div>
        );
      })}
      {exam.essays.length < 10 && (
        <Button
          variant="outline"
          onClick={() => onChange({ ...exam, essays: [...exam.essays, blankEssay()] })}
        >
          Thêm câu tự luận
        </Button>
      )}
      <ExamAnswers
        key={revision}
        exam={exam}
        onAnswer={(i, answer) => onChange({ ...exam, choices: patch(exam.choices, i, { answer }) })}
        onEssay={(i, change) => onChange({ ...exam, essays: patch(exam.essays, i, change) })}
      />
      {!exam.manual && <AiFootnote />}
      <Dialog
        open={removing !== undefined}
        onClose={() => setRemoving(undefined)}
        title="Xóa câu này?"
      >
        <p>Chữ trong câu sẽ mất.</p>
        <div className="hang">
          <Button onClick={() => removing && drop(removing.part, removing.index)}>Xóa câu</Button>
          <Button variant="outline" onClick={() => setRemoving(undefined)}>
            Giữ lại
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
