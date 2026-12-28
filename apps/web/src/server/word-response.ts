const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Trả file Word kèm tên đọc được (kế hoạch 7.3). */
export function wordResponse(bytes: Uint8Array, name: string) {
  const file = `${
    name
      .replace(/[\\/:*?"<>|\r\n]+/g, " ")
      .trim()
      .slice(0, 80) || "piochio"
  }.docx`;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": DOCX,
      "Content-Disposition": `attachment; filename="piochio.docx"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "Cache-Control": "no-store",
    },
  });
}
