"use client";

import { POST_CATEGORIES } from "@piochio/contracts";
import { ContentTable } from "./content-table";
import { useTeam } from "./store";

export function PostList({ status }: { status: string }) {
  const rows = useTeam().posts.map((post) => ({
    ...post,
    title: post.values.title,
    kind: POST_CATEGORIES[post.values.category],
  }));
  return (
    <ContentTable
      base="/nhom/bai"
      heading="Bài blog"
      create="Viết bài"
      kindHeading="Chuyên mục"
      rows={rows}
      status={status}
    />
  );
}
