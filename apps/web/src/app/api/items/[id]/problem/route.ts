import { enqueue, findItemTitle } from "@piochio/adapters";
import { z } from "zod";
import { queue, server } from "@/server/context";
import { defineRoute } from "@/server/route";

/** "Báo cho nhóm": không cần đăng nhập, không hỏi gì thêm. */
export const POST = defineRoute({
  path: "/api/items/[id]/problem",
  params: z.object({ id: z.uuid() }),
  rateLimit: { key: "problem", max: 5, total: 60, windowSeconds: 3600 },
  handler: async ({ params }) => {
    const { db, env } = server();
    const item = await findItemTitle(db, params.id);
    if (!item) return { ok: false, error: { code: "NOT_FOUND" } };
    await enqueue(await queue(), "email.send", {
      to: env.TEAM_EMAIL,
      subject: `[Báo lỗi ứng dụng] ${item.title}`,
      text: `Có người báo mục này không chạy được:\n${env.APP_ORIGIN}/cho/${item.slug}`,
    });
    return { ok: true, value: {} };
  },
});
