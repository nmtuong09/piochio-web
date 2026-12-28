/** Email báo cho người được chọn là "Người đã xem lại" (BR-03). */
import { sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import type { EmailSender } from "../email/outbox.ts";
import type { Jobs } from "./queue.ts";

export async function sendReviewNotice(
  db: Db,
  email: EmailSender,
  appOrigin: string,
  { publicationId, token }: Jobs["email.review-notice"],
) {
  const found = await db.execute<{
    to: string;
    title: string;
    publisher: string;
    slug: string;
    post: boolean;
  }>(sql`
    select m.email as to, coalesce(i.title, p.title) as title,
           pub.published_by_name as publisher, coalesce(i.slug, p.slug) as slug,
           pub.post_id is not null as post
    from publications pub
    join members m on m.name = pub.reviewer_name
    left join items i on i.id = pub.item_id
    left join posts p on p.id = pub.post_id
    where pub.id = ${publicationId}`);
  const row = found.rows[0];
  // Người xem đã rời nhóm hoặc mục đã xóa: không còn ai để báo.
  if (!row) return;
  await email.send({
    to: row.to,
    subject: `[Piochio] Bạn được ghi là đã xem lại "${row.title}"`,
    text: [
      `${row.publisher} vừa đăng "${row.title}" và chọn bạn là người đã xem lại.`,
      `Xem trang: ${appOrigin}/${row.post ? "blog" : "cho"}/${row.slug}`,
      "",
      `Nếu bạn chưa xem ${row.post ? "bài" : "mục"} này, mở link dưới rồi bấm nút xác nhận. Nó sẽ bị ẩn.`,
      `${appOrigin}/xem-lai/${token}`,
      "Link dùng một lần, hết hạn sau 7 ngày.",
    ].join("\n"),
  });
}
