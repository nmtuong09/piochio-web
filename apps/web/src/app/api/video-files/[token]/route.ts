import { findStoredFile, readPreviewToken } from "@piochio/adapters";
import { err } from "@piochio/core";
import { z } from "zod";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

/** Trả file phim theo link ký tên. `?tai=1` thì tải về máy. */
export const GET = defineRoute({
  path: "/api/video-files/[token]",
  params: z.object({ token: z.string().max(300) }),
  handler: async ({ params, request }) => {
    const { db, env, files, clock } = server();
    if (!env.VIDEO_MAKER) return err({ code: "NOT_FOUND" as const });
    const fileId = readPreviewToken(env.PREVIEW_SECRET, params.token, clock.now());
    const file = fileId ? await findStoredFile(db, fileId) : undefined;
    const bytes = file ? await files.get(file.key) : null;
    if (!file || !bytes) return err({ code: "NOT_FOUND" as const });
    const name = file.kind === "video" ? "phim.mp4" : "phu-de.vtt";
    const headers = new Headers({
      "Content-Type": file.kind === "video" ? file.mime : "text/vtt; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    });
    if (new URL(request.url).searchParams.has("tai")) {
      headers.set("Content-Disposition", `attachment; filename="${name}"`);
    }
    // Trình duyệt tua phim bằng cách xin từng đoạn.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
    const start = Number(range?.[1]);
    const end = Math.min(Number(range?.[2] || bytes.length - 1), bytes.length - 1);
    if (!range || start > end) return new Response(new Uint8Array(bytes), { headers });
    headers.set("Content-Range", `bytes ${start}-${end}/${bytes.length}`);
    return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: 206, headers });
  },
});
