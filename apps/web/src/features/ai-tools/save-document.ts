import type { DocumentTool } from "@piochio/contracts";

const FAILED = "Chưa lưu được. Thầy cô kiểm tra mạng rồi bấm lại.";

/** Lưu mới hoặc ghi đè bài đang mở. Trả mã bài, không được thì trả lời nhắn. */
export async function saveDocument(
  tool: DocumentTool,
  content: unknown,
  id: string | undefined,
): Promise<{ id: string } | { problem: string }> {
  const send = (method: string, path: string) =>
    fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool, content }),
    });
  try {
    let response = id
      ? await send("PUT", `/api/documents/${id}`)
      : await send("POST", "/api/documents");
    // Bài cũ đã bị xóa ở thẻ khác: lưu thành bài mới, không để mất chữ.
    if (id && response.status === 404) response = await send("POST", "/api/documents");
    const body = await response.json();
    if (response.ok) return { id: body.id };
    return {
      problem:
        body.code === "INVALID"
          ? "Có phần dài quá: mỗi ô tối đa 20.000 ký tự. Thầy cô rút ngắn rồi lưu lại."
          : (body.message ?? FAILED),
    };
  } catch {
    return { problem: FAILED };
  }
}
