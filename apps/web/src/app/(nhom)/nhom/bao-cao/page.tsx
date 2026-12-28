import type { Metadata } from "next";
import { ReportList } from "@/features/team/report-list";

export const metadata: Metadata = { title: "Báo cáo vi phạm" };

export default function ReportsPage() {
  return <ReportList />;
}
