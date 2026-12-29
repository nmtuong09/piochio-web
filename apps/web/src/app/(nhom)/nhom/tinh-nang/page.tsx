import type { Metadata } from "next";
import { requireAdmin } from "@/app/viewer";
import { FeatureTable } from "@/features/team/feature-table";
import { offTools } from "@/server/tool-switches";

export const metadata: Metadata = { title: "Tính năng hệ thống" };

// Khung khu nhóm đọc cookie, chấp nhận chờ server.
export const instant = false;

export default async function FeaturesPage() {
  await requireAdmin();
  return <FeatureTable off={offTools()} />;
}
