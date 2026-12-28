"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/ui/button";
import { DecisionDialog, type Pending } from "./decision-dialog";

export type ReportRow = {
  id: string;
  target: string;
  href: string;
  reason: string;
  urgent: boolean;
  note: string;
  receivedAt: string;
  late: boolean;
  /** Số giờ còn lại, hoặc đã quá hạn. */
  hours: number;
  decision: "hidden" | "kept" | null;
  decisionReason: string;
  decidedBy: string;
};

const DECIDED = { hidden: "Đã ẩn", kept: "Giữ nguyên" };

const deadline = (report: ReportRow) => {
  if (report.decision) return report.receivedAt;
  return report.late ? `Quá hạn ${report.hours} giờ` : `Còn ${report.hours} giờ`;
};

export function ReportList({
  reports,
  onCall,
}: {
  reports: ReportRow[];
  onCall?: string | undefined;
}) {
  const [pending, setPending] = useState<Pending | null>(null);
  const ask = (id: string, decision: "hidden" | "kept") => () => setPending({ id, decision });
  return (
    <>
      <h1>Báo cáo vi phạm</h1>
      <p className="phu" style={{ margin: "8px 0 20px" }}>
        {onCall ? `Người trực tuần này: ${onCall}.` : "Tuần này chưa phân công người trực."} Mỗi báo
        cáo cần quyết định trong 48 giờ từ lúc nhận.
      </p>
      <ul className="viec">
        {reports.map((report) => (
          <li key={report.id} className={report.late ? "tre" : undefined}>
            <div className="hang giua">
              <b>
                {report.reason}
                {!report.decision && report.urgent && (
                  <>
                    {" "}
                    <span className="so">GẤP</span>
                  </>
                )}
              </b>
              <span className={`nho ${report.late ? "loi" : "phu"}`}>{deadline(report)}</span>
            </div>
            <p style={{ margin: "6px 0" }}>
              <Link href={report.href}>{report.target}</Link>
            </p>
            {report.note && <p>{report.note}</p>}
            {report.decision ? (
              <p className="bao x" style={{ margin: "12px 0 0" }}>
                <b>{DECIDED[report.decision]}.</b> {report.decisionReason} ({report.decidedBy})
              </p>
            ) : (
              <div className="hang" style={{ marginTop: 12 }}>
                <Button variant="danger" onClick={ask(report.id, "hidden")}>
                  Ẩn nội dung
                </Button>
                <Button variant="outline" onClick={ask(report.id, "kept")}>
                  Giữ nguyên
                </Button>
              </div>
            )}
          </li>
        ))}
        {reports.length === 0 && <li className="phu">Chưa có báo cáo nào.</li>}
      </ul>
      <DecisionDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
