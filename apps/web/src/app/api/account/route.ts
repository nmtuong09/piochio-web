import { account } from "@/server/account";
import { defineRoute } from "@/server/route";

/** Xóa tài khoản đang đăng nhập (FR-TK-03). */
export const DELETE = defineRoute({
  path: "/api/account",
  rateLimit: { key: "account-delete", max: 10, total: 100, windowSeconds: 3600 },
  handler: async ({ actor }) => {
    const result = await account().delete(actor);
    // Chỉ ghi mã tài khoản, để xóa lại nếu phải khôi phục bản sao lưu cũ (docs/TRIEN-KHAI.md mục 6).
    if (result.ok && actor.kind === "teacher") console.info("[xoa-tai-khoan]", actor.userId);
    return result;
  },
});
