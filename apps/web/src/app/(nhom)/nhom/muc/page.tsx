import type { Metadata } from "next";
import { ItemList } from "@/features/team/content-list";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Mục trên chợ" };

export default async function Page({ searchParams }: { searchParams: Promise<{ st?: string }> }) {
  const { st = "" } = await searchParams;
  return <ItemList status={st} />;
}
