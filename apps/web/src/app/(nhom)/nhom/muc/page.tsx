import { listTeamItems } from "@piochio/adapters";
import { vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { ContentTable } from "@/features/team/content-table";
import { kindName } from "@/features/team/kind-name";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Mục trên chợ" };

export default async function Page({ searchParams }: { searchParams: Promise<{ st?: string }> }) {
  await requireMember();
  const { st = "" } = await searchParams;
  const rows = (await listTeamItems(server().db)).map((item) => ({
    slug: item.slug,
    title: item.title,
    kind: kindName(item.type, item.appGroup),
    status: item.status,
    by: item.publisher ?? "—",
    date: formatDate(vnDay(item.updatedAt)),
  }));
  return (
    <ContentTable
      base="/nhom/muc"
      heading="Mục trên chợ"
      create="Tạo mục mới"
      kindHeading="Loại"
      rows={rows}
      status={st}
    />
  );
}
