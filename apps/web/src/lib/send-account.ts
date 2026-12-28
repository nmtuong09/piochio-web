/** Gọi API tài khoản. Trả câu báo lỗi, hoặc không trả gì khi xong. */
export async function sendAccount(
  path: "/api/account" | "/api/account/consent",
  body?: { terms?: true; teacher?: true },
): Promise<string | undefined> {
  const failed = "Chưa làm được. Thầy cô kiểm tra mạng rồi thử lại.";
  try {
    const response = await fetch(path, {
      method: body ? "POST" : "DELETE",
      ...(body && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (response.ok) return undefined;
    const answer = (await response.json()) as { message?: string };
    return answer.message ?? failed;
  } catch {
    return failed;
  }
}
