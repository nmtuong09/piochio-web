import { findDownload, findItemTitle } from "@piochio/adapters";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

export const GET = defineRoute({
  path: "/api/items/[id]/download",
  params: z.object({ id: z.uuid() }),
  handler: async ({ actor, params, request }) => {
    const { db, files } = server();
    const download = await findDownload(db, params.id);
    // Nháp và Đã ẩn: chỉ thành viên nhóm mở được.
    const allowed = download && (download.status === "published" || actor.kind === "member");
    const bytes = allowed ? await files.get(download.storageKey) : null;
    if (!download || !bytes) return { ok: false, error: { code: "NOT_FOUND" } };

    const item = await findItemTitle(db, params.id);
    const extension = download.originalName.split(".").pop() ?? "bin";
    const readable = `${item?.title ?? download.slug}.${extension}`.replace(/[\\/:*?"<>|]/g, "");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": download.mime,
        // Xem trước chỉ cho PDF; loại khác luôn tải về.
        "Content-Disposition": `${
          download.mime === "application/pdf" && new URL(request.url).searchParams.has("xem")
            ? "inline"
            : "attachment"
        }; filename="${download.slug}.${extension}"; filename*=UTF-8''${encodeURIComponent(readable)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache",
      },
    });
  },
});
