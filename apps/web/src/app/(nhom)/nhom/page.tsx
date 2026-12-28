import type { Metadata } from "next";
import { NeedList } from "@/features/team/need-list";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Nhu cầu của giáo viên" };

export default async function NeedsPage({
  searchParams,
}: {
  searchParams: Promise<{ cap?: string }>;
}) {
  const { cap = "" } = await searchParams;
  return <NeedList grade={cap} />;
}
