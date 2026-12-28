"use client";

import { useState } from "react";
import type { MockComment } from "@/mock/community-feedback";
import { LinkButton } from "@/ui/button";
import { showToast } from "@/ui/toast";
import type { Viewer } from "@/ui/viewer";
import { CommentEntry } from "./comment-entry";
import { CommentForm } from "./comment-form";

/** Khối bình luận dưới bài viết. */
export function Comments({ initial, viewer }: { initial: MockComment[]; viewer: Viewer }) {
  const [comments, setComments] = useState(initial);
  const visible = comments.filter((comment) => !comment.hidden).length;
  const change = (id: number, patch: Partial<MockComment>, message: string) => {
    setComments((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    showToast(message);
  };
  const add = (text: string) => {
    const name = viewer.kind === "member" ? "Lê Mai [mẫu]" : "Cô Hạnh [mẫu]";
    setComments((list) => [{ id: Date.now(), name, text, date: "Vừa xong", mine: true }, ...list]);
    showToast("Đã gửi bình luận");
  };
  return (
    <section style={{ marginTop: 48 }}>
      <h2>Bình luận{visible > 0 && ` (${visible})`}</h2>
      {viewer.kind === "guest" ? (
        <div className="bao t hang giua">
          <span>Đăng nhập để bình luận cùng thầy cô khác.</span>
          <LinkButton href="/dang-nhap">Đăng nhập</LinkButton>
        </div>
      ) : (
        <CommentForm onSend={add} />
      )}
      <ul className="bl" style={{ padding: 0 }}>
        {comments.map((comment) => (
          <CommentEntry
            key={comment.id}
            comment={comment}
            viewer={viewer}
            onEdit={(text) => change(comment.id, { text }, "Đã lưu")}
            onDelete={() => {
              setComments((list) => list.filter((c) => c.id !== comment.id));
              showToast("Đã xóa bình luận");
            }}
            onHide={() => change(comment.id, { hidden: true }, "Đã ẩn bình luận")}
          />
        ))}
        {comments.length === 0 && (
          <li className="phu">Chưa có bình luận. Thầy cô viết bình luận đầu tiên nhé.</li>
        )}
      </ul>
    </section>
  );
}
