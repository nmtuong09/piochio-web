import { findDownload, findItemTitle } from "@piochio/adapters";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

export const GET = defineRoute({
  path: "/api/items/[id]/download",
  params: z.object({ id: z.uuid() }),
  handler: async ({ actor, params, request }) => {
    const { db, files, preview } = server();
    const download = await findDownload(db, params.id);
    // Nháp và Đã ẩn: chỉ thành viên nhóm mở được.
    const allowed = download && (download.status === "published" || actor.kind === "member");
    if (!download || !allowed) return { ok: false, error: { code: "NOT_FOUND" } };

    const view = new URL(request.url).searchParams.has("xem");
    const extension = download.originalName.split(".").pop() ?? "bin";
    // Word, PowerPoint không xem thẳng trên trình duyệt được: xem bản PDF đổi từ file đó.
    if (view && (extension === "docx" || extension === "pptx")) {
      const pdf = await preview(params.id + "-" + download.fileId, extension, () =>
        files.get(download.storageKey),
      );
      if (!pdf) return { ok: false, error: { code: "NOT_FOUND" } };
      return new Response(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${download.slug}.pdf"`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-cache",
        },
      });
    }

    const bytes = await files.get(download.storageKey);
    if (!bytes) return { ok: false, error: { code: "NOT_FOUND" } };
    const item = await findItemTitle(db, params.id);
    const readable = `${item?.title ?? download.slug}.${extension}`.replace(/[\\/:*?"<>|]/g, "");
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": download.mime,
        // Không đổi sang PDF thì chỉ PDF mở được trên trang; loại khác luôn tải về.
        "Content-Disposition": `${
          download.mime === "application/pdf" && view ? "inline" : "attachment"
        }; filename="${download.slug}.${extension}"; filename*=UTF-8''${encodeURIComponent(readable)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache",
      },
    });
  },
});
