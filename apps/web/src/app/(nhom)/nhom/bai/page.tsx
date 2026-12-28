import { listTeamPosts } from "@piochio/adapters";
import { POST_CATEGORIES, type PostCategory } from "@piochio/contracts";
import { vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { ContentTable } from "@/features/team/content-table";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Bài blog" };

export default async function Page({ searchParams }: { searchParams: Promise<{ st?: string }> }) {
  await requireMember();
  const { st = "" } = await searchParams;
  const rows = (await listTeamPosts(server().db)).map((post) => ({
    slug: post.slug,
    title: post.title,
    kind: POST_CATEGORIES[post.category as PostCategory] ?? "",
    status: post.status,
    by: post.publisher ?? "",
    date: formatDate(vnDay(post.updatedAt)),
  }));
  return (
    <ContentTable
      base="/nhom/bai"
      heading="Bài blog"
      create="Viết bài"
      kindHeading="Chuyên mục"
      rows={rows}
      status={st}
    />
  );
}
