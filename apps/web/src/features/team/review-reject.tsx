"use client";

import { useState } from "react";
import { Button, LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";

const RESULTS = {
  done: ["Đã ẩn mục", "Nhóm xem lại rồi đăng lại khi đã có người xem."],
  gone: ["Link không còn dùng được", "Link đã dùng rồi hoặc đã quá 7 ngày."],
  failed: ["Chưa làm được", "Trang đang có lỗi. Thử lại sau ít phút."],
} as const;

export function ReviewReject({ token }: { token: string }) {
  const [state, setState] = useState<"ask" | "sending" | keyof typeof RESULTS>("ask");
  const send = async () => {
    setState("sending");
    const response = await fetch(`/api/review/${encodeURIComponent(token)}`, {
      method: "POST",
    }).catch(() => null);
    setState(response?.ok ? "done" : response?.status === 404 ? "gone" : "failed");
  };
  if (state === "ask" || state === "sending") {
    return (
      <EmptyState
        level={1}
        title="Bạn chưa xem mục này?"
        text="Bấm nút dưới thì mục bị ẩn khỏi trang. Đã xem rồi thì đóng trang này."
      >
        <Button onClick={send} aria-busy={state === "sending"} disabled={state === "sending"}>
          Tôi chưa xem mục này
        </Button>
      </EmptyState>
    );
  }
  const [title, text] = RESULTS[state];
  return (
    <div role="status">
      <EmptyState level={1} title={title} text={text}>
        <LinkButton href="/" variant="outline">
          Trang chủ
        </LinkButton>
      </EmptyState>
    </div>
  );
}
