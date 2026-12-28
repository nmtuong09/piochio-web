"use client";

import { useState } from "react";
import { Button, LinkButton } from "@/ui/button";
import { EmptyState } from "@/ui/empty-state";

const results = (kind: string): Record<"done" | "kept" | "gone" | "failed", [string, string]> => ({
  done: [`Đã ẩn ${kind}`, "Nhóm xem lại rồi đăng lại khi đã có người xem."],
  kept: [
    `Không cần ẩn ${kind} này`,
    `Có người khác đã xem lại bản đang đăng, hoặc ${kind} đã được ẩn trước đó.`,
  ],
  gone: ["Link không còn dùng được", "Link đã dùng rồi hoặc đã quá 7 ngày."],
  failed: ["Chưa làm được", "Trang đang có lỗi. Thử lại sau ít phút."],
});

export function ReviewReject({ token, kind }: { token: string; kind: "mục" | "bài" }) {
  const [state, setState] = useState<"ask" | "sending" | keyof ReturnType<typeof results>>("ask");
  const send = async () => {
    setState("sending");
    const response = await fetch(`/api/review/${encodeURIComponent(token)}`, {
      method: "POST",
    }).catch(() => null);
    if (!response?.ok) return setState(response?.status === 404 ? "gone" : "failed");
    const { hidden } = await response.json();
    setState(hidden ? "done" : "kept");
  };
  if (state === "ask" || state === "sending") {
    return (
      <EmptyState
        level={1}
        title={`Bạn chưa xem ${kind} này?`}
        text={`Bấm nút dưới thì ${kind} bị ẩn khỏi trang. Đã xem rồi thì đóng trang này.`}
      >
        <Button onClick={send} aria-busy={state === "sending"} disabled={state === "sending"}>
          Tôi chưa xem {kind} này
        </Button>
      </EmptyState>
    );
  }
  const [title, text] = results(kind)[state];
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
