import { findImage } from "@piochio/adapters";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

/** Ảnh minh họa đã tải lên. Ảnh của mục chưa đăng chỉ thành viên nhóm xem được. */
export const GET = defineRoute({
  path: "/api/files/[id]",
  params: z.object({ id: z.uuid() }),
  handler: async ({ actor, params, request }) => {
    const { db, files } = server();
    const image = await findImage(db, params.id);
    const allowed = image && (image.published || actor.kind === "member");
    // Mã file không bao giờ đổi nội dung, nên mã là dấu nhận biết: xét quyền xong mới trả 304.
    const headers = {
      ETag: `"${params.id}"`,
      // Hỏi lại mỗi lần để ẩn mục là có hiệu lực ngay.
      "Cache-Control": "private, no-cache",
    };
    if (allowed && request.headers.get("if-none-match")?.includes(headers.ETag)) {
      return new Response(null, { status: 304, headers });
    }
    const bytes = allowed ? await files.get(image.storageKey) : null;
    if (!image || !bytes) return { ok: false, error: { code: "NOT_FOUND" } };
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...headers,
        "Content-Type": image.mime,
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
});
