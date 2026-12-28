import type { Metadata } from "next";
import { fakeParam } from "@/dev/fake";
import { BlogList } from "@/features/blog/blog-list";
import { publishedPosts } from "@/mock";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Blog" };

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ cm?: string | string[]; tt?: string | string[] }>;
}) {
  const { cm, tt } = await searchParams;
  return (
    <BlogList
      posts={publishedPosts()}
      category={typeof cm === "string" ? cm : undefined}
      forceEmpty={fakeParam(tt) === "trong"}
    />
  );
}
