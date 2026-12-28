"use client";

import { useState } from "react";
import type { MockComment } from "@/mock/community-feedback";
import type { Viewer } from "@/ui/viewer";
import { BodyDialog } from "./body-dialog";
import { CommentForm } from "./comment-form";
import { ReportLink } from "./report-link";

export function CommentEntry({
  comment,
  viewer,
  onEdit,
  onDelete,
  onHide,
}: {
  comment: MockComment;
  viewer: Viewer;
  onEdit: (text: string) => void;
  onDelete: () => void;
  onHide: () => void;
}) {
  const [editing, setEditing] = useState(false);
  if (comment.hidden) {
    return viewer.kind === "member" ? <li className="phu">Bình luận đã ẩn.</li> : null;
  }
  return (
    <li>
      <b>{comment.name}</b> <span className="phu nho">{comment.date}</span>
      <p>{comment.text}</p>
      {comment.mine && viewer.kind !== "guest" ? (
        <>
          <button type="button" className="lien" onClick={() => setEditing(true)}>
            Sửa
          </button>{" "}
          <button type="button" className="lien d" onClick={onDelete}>
            Xóa
          </button>
          <BodyDialog open={editing} onClose={() => setEditing(false)} title="Sửa bình luận">
            <CommentForm
              editing
              initial={comment.text}
              onSend={(text) => {
                onEdit(text);
                setEditing(false);
              }}
            />
          </BodyDialog>
        </>
      ) : viewer.kind === "member" ? (
        <button type="button" className="lien d" onClick={onHide}>
          Ẩn bình luận
        </button>
      ) : (
        <ReportLink viewer={viewer} subject={`bình luận của ${comment.name}`} label="Báo cáo" />
      )}
    </li>
  );
}
