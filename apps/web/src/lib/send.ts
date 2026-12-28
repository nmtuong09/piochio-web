/** Gửi một thay đổi lên máy chủ. Lỗi thì trả lời nhắn tiếng Việt của máy chủ. */
export async function send(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const response = await fetch(path, {
    method,
    headers: { "content-type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  }).catch(() => undefined);
  if (response?.ok) return { ok: true };
  const result = await response?.json().catch(() => undefined);
  return {
    ok: false,
    message: result?.message ?? "Không gửi được. Thầy cô kiểm tra mạng rồi thử lại.",
  };
}
