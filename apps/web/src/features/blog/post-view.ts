import { POST_CATEGORIES } from "@piochio/contracts";
import { formatDate, type Post } from "@/mock";
import type { PostCardData } from "@/ui/cards";

export function toPostCard(post: Post): PostCardData {
  return {
    href: `/blog/${post.slug}`,
    art: post.art,
    category: POST_CATEGORIES[post.category],
    title: post.title,
    summary: post.summary,
    date: formatDate(post.publishedAt),
  };
}
