"use client";

import { GRADES, gradeTheme, SUBJECTS } from "@piochio/contracts";
import { useEffect } from "react";
import type { Experiment } from "@/data/types";
import { recordUse } from "@/lib/record-use";
import { ExperimentCard } from "@/ui/cards";

export function ExperimentGrid({ experiments }: { experiments: Experiment[] }) {
  return (
    <div className="luoi">
      {experiments.map((experiment) => (
        // Liên kết trong thẻ lo bàn phím; ở đây chỉ nghe thêm cú bấm.
        // biome-ignore lint/a11y/noStaticElementInteractions: xem trên
        // biome-ignore lint/a11y/useKeyWithClickEvents: xem trên
        <div
          key={experiment.id}
          style={{ display: "contents" }}
          onClick={() => recordUse({ id: experiment.itemId, slug: experiment.item })}
        >
          <ExperimentCard
            href={`/cho/${experiment.item}/mo?tn=${experiment.slug}`}
            theme={experiment.subject || gradeTheme(experiment.grades)}
            art={experiment.art}
            subject={SUBJECTS[experiment.subject]}
            question={experiment.question}
            name={experiment.name}
            adjustable={experiment.adjustable}
            grades={experiment.grades.map((grade) => GRADES[grade]).join(", ")}
            isTrial={experiment.isTrial}
          />
        </div>
      ))}
    </div>
  );
}

/** Mở bằng ?phan=tn thì cuộn tới Phòng thí nghiệm. */
export function ScrollToLab({ active }: { active: boolean }) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: đổi môn thì không cuộn lại
  useEffect(() => {
    if (!active) return;
    const section = document.getElementById("phan-tn");
    if (!section) return;
    // Người dùng đã đứng ở trong phần này (hoặc phía dưới) trước khi trang chạy xong: không giật focus đi.
    const at = section.compareDocumentPosition(document.activeElement ?? document.body);
    if (at & Node.DOCUMENT_POSITION_FOLLOWING) return;
    section.scrollIntoView();
    section.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, []);
  return null;
}
