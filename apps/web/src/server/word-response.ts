const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Trả file Word kèm tên đọc được (kế hoạch 7.3). */
export function wordResponse(bytes: Uint8Array, name: string) {
  const file = `${
    // Cắt theo ký tự trọn vẹn: cắt đôi một biểu tượng cảm xúc thì tên file hỏng.
    [
      ...name
        .replace(/\p{Surrogate}/gu, "\ufffd")
        .replace(/[\\/:*?"<>|\s]+/g, " ")
        .trim(),
    ]
      .slice(0, 80)
      .join("") || "piochio"
  }.docx`;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": DOCX,
      "Content-Disposition": `attachment; filename="piochio.docx"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "Cache-Control": "no-store",
    },
  });
}
