"use client";

import { track } from "@/lib/track";
import { LinkButton } from "@/ui/button";

export function OpenItemButton({
  postId,
  item,
}: {
  postId: string;
  item: { id: string; slug: string; type: string };
}) {
  return (
    <LinkButton
      href={`/cho/${item.slug}`}
      onClick={() => track("blog_open_item", { post_id: postId, item_id: item.id })}
    >
      {item.type === "app" ? "Chơi ngay" : "Xem học liệu"}
    </LinkButton>
  );
}
