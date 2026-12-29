"use client";

import { useState } from "react";
import { Button, LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";

/** Đánh dấu yêu thích. `saved` không có nghĩa là khách: mời đăng nhập rồi quay lại đúng mục. */
export function FavoriteButton({
  itemId,
  slug,
  saved,
}: {
  itemId: string;
  slug: string;
  saved: boolean | undefined;
}) {
  const [on, setOn] = useState(saved === true);
  const [sending, setSending] = useState(false);
  if (saved === undefined) {
    return (
      <LinkButton href={`/dang-nhap?quay=${encodeURIComponent(`/cho/${slug}`)}`} variant="text">
        Lưu vào yêu thích
      </LinkButton>
    );
  }
  const toggle = async () => {
    setSending(true);
    let done = false;
    try {
      const response = await fetch(`/api/items/${itemId}/favorite`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ on: !on }),
      });
      done = response.ok;
    } catch {}
    setSending(false);
    if (!done) return showToast("Chưa làm được. Thầy cô thử lại.");
    setOn(!on);
    showToast(on ? "Đã bỏ khỏi yêu thích" : "Đã lưu vào yêu thích");
  };
  return (
    <Button variant="text" aria-pressed={on} disabled={sending} onClick={toggle}>
      {on ? "Đã yêu thích" : "Lưu vào yêu thích"}
    </Button>
  );
}
