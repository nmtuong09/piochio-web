"use client";

import { useRouter } from "next/navigation";
import { send } from "@/lib/send";
import { track } from "@/lib/track";
import { LoginLink } from "@/ui/login-link";
import { showToast } from "@/ui/toast";
import type { Viewer } from "@/ui/viewer";
import { CommentEntry, type CommentView } from "./comment-entry";
import { CommentForm } from "./comment-form";

/** Khối bình luận dưới bài viết. */
export function Comments({
  postId,
  comments,
  viewer,
}: {
  postId: string;
  comments: CommentView[];
  viewer: Viewer;
}) {
  const router = useRouter();
  const visible = comments.filter((comment) => !comment.hidden).length;
  const change = async (work: ReturnType<typeof send>, message: string) => {
    const sent = await work;
    showToast(sent.ok ? message : sent.message);
    // Lỗi cũng đọc lại: bình luận có thể đã bị ẩn hoặc xóa ở máy khác.
    router.refresh();
    return sent.ok;
  };
  const add = async (text: string) => {
    const sent = await change(
      send("POST", `/api/posts/${postId}/comments`, { text }),
      "Đã gửi bình luận",
    );
    if (sent) track("comment_create", { post_id: postId });
    return sent;
  };
  return (
    <section style={{ marginTop: 48 }}>
      <h2>Bình luận{visible > 0 && ` (${visible})`}</h2>
      {viewer.kind === "guest" ? (
        <div className="bao t hang giua">
          <span>Đăng nhập để bình luận cùng thầy cô khác.</span>
          <LoginLink />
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
            onEdit={(text) =>
              change(send("PATCH", `/api/comments/${comment.id}`, { text }), "Đã lưu")
            }
            onDelete={() =>
              change(send("DELETE", `/api/comments/${comment.id}`), "Đã xóa bình luận")
            }
            onHide={() =>
              change(send("POST", `/api/team/comments/${comment.id}/hide`), "Đã ẩn bình luận")
            }
          />
        ))}
        {comments.length === 0 && (
          <li className="phu">Chưa có bình luận. Thầy cô viết bình luận đầu tiên nhé.</li>
        )}
      </ul>
    </section>
  );
}
