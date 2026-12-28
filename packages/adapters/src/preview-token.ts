/** Link xem bản nháp, hạn 10 phút. `app-host` kiểm cùng định dạng này. */
import { createHmac } from "node:crypto";

export const PREVIEW_TTL_SECONDS = 600;

export function signPreviewToken(secret: string, fileId: string, now: Date): string {
  const expires = Math.floor(now.getTime() / 1000) + PREVIEW_TTL_SECONDS;
  const payload = `${fileId.toLowerCase()}.${expires}`;
  const mac = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${mac}`;
}
