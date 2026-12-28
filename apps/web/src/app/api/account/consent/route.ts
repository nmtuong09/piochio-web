import { consentSchema } from "@piochio/contracts";
import { account } from "@/server/account";
import { defineRoute } from "@/server/route";

/** Đồng ý lại điều khoản, xác nhận từ 18 tuổi và là giáo viên. */
export const POST = defineRoute({
  path: "/api/account/consent",
  rateLimit: { key: "consent", max: 20, total: 200, windowSeconds: 3600 },
  body: consentSchema,
  handler: ({ actor, body }) => account().consent(actor, body),
});
