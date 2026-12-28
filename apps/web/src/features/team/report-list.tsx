"use client";

import Link from "next/link";
import { useState } from "react";
import { type Decision, ON_CALL, type Report } from "@/mock/team";
import { Button } from "@/ui/button";
import { DecisionDialog, type Pending } from "./decision-dialog";
import { useTeam } from "./store";

const LIMIT = 48;
const isLate = (report: Report) => !report.decision && report.hours > LIMIT;

function deadline(report: Report) {
  if (report.decision) return report.receivedAt;
  return report.hours > LIMIT
    ? `Quá hạn ${report.hours - LIMIT} giờ`
    : `Còn ${LIMIT - report.hours} giờ`;
}

export function ReportList() {
  const { reports } = useTeam();
  const [pending, setPending] = useState<Pending | null>(null);
  // Chưa quyết định lên trước, chờ lâu nhất trên cùng (nên quá hạn luôn ở đầu).
  const sorted = [...reports].sort(
    (a, b) => Number(Boolean(a.decision)) - Number(Boolean(b.decision)) || b.hours - a.hours,
  );
  const ask = (id: number, decision: Decision) => () => setPending({ id, decision });
  return (
    <>
      <h1>Báo cáo vi phạm</h1>
      <p className="phu" style={{ margin: "8px 0 20px" }}>
        Người trực tuần này: {ON_CALL}. Mỗi báo cáo cần quyết định trong 48 giờ từ lúc nhận.
      </p>
      <ul className="viec">
        {sorted.map((report) => (
          <li key={report.id} className={isLate(report) ? "tre" : undefined}>
            <div className="hang giua">
              <b>
                {report.reason}
                {!report.decision && report.reason.includes("trẻ em") && (
                  <>
                    {" "}
                    <span className="so">GẤP</span>
                  </>
                )}
              </b>
              <span className={`nho ${isLate(report) ? "loi" : "phu"}`}>{deadline(report)}</span>
            </div>
            <p style={{ margin: "6px 0" }}>
              <Link href={report.href}>{report.target}</Link>
            </p>
            {report.note && <p>{report.note}</p>}
            {report.decision ? (
              <p className="bao x" style={{ margin: "12px 0 0" }}>
                <b>{report.decision}.</b> {report.decisionReason}
              </p>
            ) : (
              <div className="hang" style={{ marginTop: 12 }}>
                <Button variant="danger" onClick={ask(report.id, "Đã ẩn")}>
                  Ẩn nội dung
                </Button>
                <Button variant="outline" onClick={ask(report.id, "Giữ nguyên")}>
                  Giữ nguyên
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <DecisionDialog pending={pending} onClose={() => setPending(null)} />
    </>
  );
}
