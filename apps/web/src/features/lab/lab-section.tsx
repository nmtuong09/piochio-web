import { SUBJECTS, type Subject } from "@piochio/contracts";
import Link from "next/link";
import { LabMascot } from "@/art/figures";
import type { Experiment } from "@/data/types";
import { LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";
import { Wrap } from "@/ui/layout";
import { ExperimentGrid, ScrollToLab } from "./experiment-grid";

const STEPS = [
  ["Đoán", "Chọn hoặc viết điều mình nghĩ"],
  ["Đổi", "Kéo, xoay, đổi số"],
  ["Đo", "Đọc số đo, so với điều đã đoán"],
  ["Kết luận", "Nói lại bằng lời của mình"],
];
const BASE = "/cong-cu?phan=tn";

/** Phòng thí nghiệm: mỗi thẻ là một câu hỏi, lọc theo môn trên đường dẫn. */
export function LabSection({
  experiments,
  subject,
  scroll,
}: {
  experiments: Experiment[];
  subject?: string;
  scroll: boolean;
}) {
  if (experiments.length === 0) return null;
  const subjects = [...new Set(experiments.map((e) => e.subject))];
  const shown = experiments.filter((e) => !subject || e.subject === subject);
  const tab = (code: Subject | undefined, label: string, count: number) => (
    <Link
      key={label}
      href={code ? `${BASE}&mon=${code}` : BASE}
      scroll={false}
      aria-current={subject === code ? "page" : undefined}
    >
      {label} <small>{count}</small>
    </Link>
  );
  return (
    <>
      <section className="phongtn" id="phan-tn">
        <Wrap>
          <div className="dautn">
            <div>
              <h2 tabIndex={-1}>Phòng thí nghiệm</h2>
              <p>
                Mỗi thí nghiệm mở đầu bằng một câu hỏi. Học sinh đoán trước, rồi mới làm để kiểm
                tra. Mở là làm, không cần đăng nhập.
              </p>
            </div>
            <LabMascot />
          </div>
          <ol className="buoc">
            {STEPS.map(([name, text]) => (
              <li key={name}>
                <b>{name}</b>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </Wrap>
      </section>
      <Wrap>
        <nav className="nut3 montn" aria-label="Môn">
          {tab(undefined, "Tất cả", experiments.length)}
          {subjects.map((code) =>
            tab(code, SUBJECTS[code], experiments.filter((e) => e.subject === code).length),
          )}
        </nav>
        {shown.length > 0 ? (
          <ExperimentGrid experiments={shown} />
        ) : (
          <EmptyState
            title="Môn này chưa có thí nghiệm"
            text="Thầy cô xem môn khác, hoặc kể cho nhóm thí nghiệm mình cần."
          >
            <LinkButton href={BASE}>Xem tất cả</LinkButton>
          </EmptyState>
        )}
      </Wrap>
      <ScrollToLab active={scroll} />
    </>
  );
}
