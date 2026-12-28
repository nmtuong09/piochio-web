import type { Metadata } from "next";
import { ReportList } from "@/features/team/report-list";

export const metadata: Metadata = { title: "Báo cáo vi phạm" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

export default function ReportsPage() {
  return <ReportList />;
}
