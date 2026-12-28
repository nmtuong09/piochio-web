/** Gửi bản đã sửa lên, nhận file Word rồi lưu về máy. */
export async function downloadWord(path: string, document_: unknown): Promise<boolean> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(document_),
    });
    if (!response.ok) return false;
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
    return true;
  } catch {
    return false;
  }
}
