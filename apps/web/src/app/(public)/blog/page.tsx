import { POST_CATEGORIES } from "@piochio/contracts";
import type { Metadata } from "next";
import { fakeParam } from "@/dev/fake";
import { BlogList } from "@/features/blog/blog-list";
import { getPostCards } from "@/server/blog";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = {
  title: "Blog",
  description: "Cách dùng từng game, kinh nghiệm dạy học với AI và tin của nhóm.",
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ cm?: string | string[]; tt?: string | string[] }>;
}) {
  const { cm, tt } = await searchParams;
  const category = typeof cm === "string" && Object.hasOwn(POST_CATEGORIES, cm) ? cm : undefined;
  const posts = fakeParam(tt) === "trong" ? [] : await getPostCards({ category });
  return <BlogList posts={posts} category={category} />;
}
