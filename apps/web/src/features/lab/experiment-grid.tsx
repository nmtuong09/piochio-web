"use client";

import { GRADES, gradeTheme, SUBJECTS } from "@piochio/contracts";
import { useEffect } from "react";
import { type Experiment, findItem } from "@/mock";
import { ExperimentCard } from "@/ui/cards";

/** Bấm thẻ thì ghi mục đã dùng (lượt dùng thật đếm ở máy chủ, từ G2). */
function markUsed(slug: string) {
  try {
    localStorage.setItem(`piochio:used:${slug}`, "1");
  } catch {}
}

export function ExperimentGrid({ experiments }: { experiments: Experiment[] }) {
  return (
    <div className="luoi">
      {experiments.map((experiment) => {
        const item = findItem(experiment.item);
        if (!item) return null;
        return (
          // Liên kết trong thẻ lo bàn phím; ở đây chỉ nghe thêm cú bấm.
          // biome-ignore lint/a11y/noStaticElementInteractions: xem trên
          // biome-ignore lint/a11y/useKeyWithClickEvents: xem trên
          <div
            key={experiment.id}
            style={{ display: "contents" }}
            onClick={() => markUsed(item.slug)}
          >
            <ExperimentCard
              href={`/cho/${item.slug}/mo?tn=${experiment.id}`}
              theme={experiment.subject || gradeTheme(item.grades)}
              art={experiment.art}
              subject={SUBJECTS[experiment.subject]}
              question={experiment.question}
              name={experiment.name}
              adjustable={experiment.adjustable}
              grades={item.grades.map((grade) => GRADES[grade]).join(", ")}
              isTrial={item.betaSubject !== null}
            />
          </div>
        );
      })}
    </div>
  );
}

/** Mở bằng ?phan=tn thì cuộn tới Phòng thí nghiệm. */
export function ScrollToLab({ active }: { active: boolean }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: đổi môn thì không cuộn lại
  useEffect(() => {
    if (!active) return;
    const section = document.getElementById("phan-tn");
    section?.scrollIntoView();
    section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, []);
  return null;
}
