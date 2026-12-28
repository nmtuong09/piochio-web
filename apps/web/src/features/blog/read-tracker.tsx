"use client";

import { useEffect } from "react";
import { track } from "@/lib/track";

// Bấm Back về bài thì hiệu ứng chạy lại; nhớ bài đã ghi để không đếm thêm lần nữa.
const sent = new Set<string>();

/** Mở bài thì ghi một sự kiện đọc. */
export function ReadTracker({ postId }: { postId: string }) {
  useEffect(() => {
    if (sent.has(postId)) return;
    sent.add(postId);
    track("blog_read", { post_id: postId });
  }, [postId]);
  return null;
}
