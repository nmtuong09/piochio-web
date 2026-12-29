"use client";

import { Editable } from "../editable";
import { AiFootnote } from "../tool-result-view";
import type { LessonPlan } from "./lesson-def";

const PARTS = ["a) Mục tiêu", "b) Nội dung", "c) Sản phẩm", "d) Tổ chức thực hiện"];
const center = { textAlign: "center" } as const;
const replace = <T,>(list: T[], index: number, value: T) =>
  list.map((item, i) => (i === index ? value : item));

export function LessonResult({
  plan,
  onChange,
}: {
  plan: LessonPlan;
  onChange: (plan: LessonPlan) => void;
}) {
  return (
    <div className="giaoan">
      <p style={center} className="dam">
        KẾ HOẠCH BÀI DẠY
      </p>
      <Editable
        as="h2"
        style={{ ...center, marginTop: 4 }}
        label="Tên bài"
        value={plan.title}
        onChange={(title) => onChange({ ...plan, title })}
      />
      <p style={center} className="phu">
        Môn {plan.subject}, lớp {plan.grade}. Thời gian: {plan.periods} tiết{" "}
        {!plan.manual && <span className="nhanai">AI hỗ trợ</span>}
      </p>
      <h2>I. Mục tiêu</h2>
      {plan.goals.map(([heading, text], i) => (
        <div key={heading}>
          <h3>{heading}</h3>
          <Editable
            label={heading}
            value={text}
            onChange={(next) =>
              onChange({ ...plan, goals: replace(plan.goals, i, [heading, next]) })
            }
          />
        </div>
      ))}
      <h2>II. Thiết bị dạy học và học liệu</h2>
      <Editable
        label="Thiết bị"
        value={plan.equipment}
        onChange={(equipment) => onChange({ ...plan, equipment })}
      />
      <h2>III. Tiến trình dạy học</h2>
      {plan.activities.map((activity, i) => (
        <div className="hd" key={activity[0]}>
          <h3>{activity[0]}</h3>
          {PARTS.map((part, j) => (
            <p key={part}>
              <b>{part}:</b>{" "}
              <Editable
                as="span"
                label={part}
                value={activity[j + 1] ?? ""}
                onChange={(next) =>
                  onChange({
                    ...plan,
                    activities: replace(plan.activities, i, replace(activity, j + 1, next)),
                  })
                }
              />
            </p>
          ))}
        </div>
      ))}
      {!plan.manual && <AiFootnote />}
    </div>
  );
}
