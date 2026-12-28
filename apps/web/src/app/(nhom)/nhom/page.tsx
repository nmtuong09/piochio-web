import { listItemsWithoutGuide } from "@piochio/adapters";
import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { NeedList } from "@/features/team/need-list";
import { server } from "@/server/context";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Nhu cầu của giáo viên" };

export default async function NeedsPage({
  searchParams,
}: {
  searchParams: Promise<{ cap?: string }>;
}) {
  await requireMember();
  const { cap = "" } = await searchParams;
  return <NeedList grade={cap} noGuide={await listItemsWithoutGuide(server().db)} />;
}
