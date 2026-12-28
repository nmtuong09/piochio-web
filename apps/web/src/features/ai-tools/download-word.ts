const FAILED = "Chưa tải được file. Thầy cô thử lại, hoặc báo cho nhóm.";
const TOO_LONG =
  "Có phần dài quá: tên bài tối đa 500 ký tự, mỗi ô tối đa 20.000 ký tự. Thầy cô rút ngắn rồi tải lại.";

/** Gửi bản đã sửa lên, nhận file Word rồi lưu về máy. Không được thì trả lời nhắn cho thầy cô. */
export async function downloadWord(path: string, document_: unknown): Promise<string | undefined> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(document_),
    });
    if (!response.ok) {
      const { code, message } = await response.json();
      return code === "INVALID" ? TOO_LONG : (message ?? FAILED);
    }
    const encoded = /filename\*=UTF-8''([^;]+)/.exec(
      response.headers.get("content-disposition") ?? "",
    )?.[1];
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = encoded ? decodeURIComponent(encoded) : "piochio.docx";
    link.click();
    // Đợi trình duyệt bắt đầu tải rồi mới bỏ địa chỉ tạm.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return undefined;
  } catch {
    return FAILED;
  }
}
