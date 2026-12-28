import type { Actor } from "../../shared/actor.ts";

type Status = "draft" | "published" | "hidden";
type Kind = "app" | "material" | "livestream";

/** Nháp chỉ thành viên nhóm xem được. Mục đã ẩn vẫn có trang báo "không còn trên chợ". */
export const canSeeItem = (status: Status, actor: Pick<Actor, "kind">): boolean =>
  status !== "draft" || actor.kind === "member";

/** Mở trong khung chạy: học liệu thì tải về, mục đã ẩn thì không ai mở. */
export const canOpenItem = (
  item: { type: Kind; status: Status },
  actor: Pick<Actor, "kind">,
): boolean =>
  item.type !== "material" && item.status !== "hidden" && canSeeItem(item.status, actor);
