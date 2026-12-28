"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

/** Mở bài thì ghi một sự kiện đọc. */
export function ReadTracker({ postId }: { postId: string }) {
  useEffect(() => {
    track("blog_read", { post_id: postId });
  }, [postId]);
  return null;
}
