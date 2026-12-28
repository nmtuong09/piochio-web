import { listReports, onCallName } from "@piochio/adapters";
import { aiCalendar, DECIDE_WITHIN_HOURS, vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { ReportList } from "@/features/team/report-list";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

export const metadata: Metadata = { title: "Báo cáo vi phạm" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

export default async function ReportsPage() {
  await requireMember();
  const { db, clock } = server();
  const rows = await listReports(db);
  const now = clock.now();
  const reports = rows.map((row) => {
    const waited = now.getTime() - row.createdAt.getTime();
    const left = DECIDE_WITHIN_HOURS * 3_600_000 - waited;
    return {
      id: row.id,
      target: row.label,
      href: row.path,
      reason: row.reasonLabel,
      urgent: row.reason === "not_for_children",
      note: row.note,
      receivedAt: formatDate(vnDay(row.createdAt)),
      late: !row.decision && left < 0,
      hours: Math.ceil(Math.abs(left) / 3_600_000),
      decision: row.decision,
      decisionReason: row.decisionNote ?? "",
      decidedBy: row.decidedByName ?? "",
    };
  });
  return <ReportList reports={reports} onCall={await onCallName(db, aiCalendar(now).weekStart)} />;
}
