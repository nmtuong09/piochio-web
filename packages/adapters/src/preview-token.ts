/** Link xem bản nháp, hạn 10 phút. `app-host` kiểm cùng định dạng này. */
import { createHmac, timingSafeEqual } from "node:crypto";

export const PREVIEW_TTL_SECONDS = 600;

export function signPreviewToken(secret: string, fileId: string, now: Date): string {
  const expires = Math.floor(now.getTime() / 1000) + PREVIEW_TTL_SECONDS;
  const payload = `${fileId.toLowerCase()}.${expires}`;
  const mac = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${mac}`;
}

/** Trả mã file nếu chữ ký đúng và còn hạn. */
export function readPreviewToken(secret: string, token: string, now: Date): string | undefined {
  const [encoded = "", mac = ""] = token.split(".");
  const payload = Buffer.from(encoded, "base64url").toString();
  const want = createHmac("sha256", secret).update(payload).digest();
  const got = Buffer.from(mac, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return undefined;
  const [fileId = "", expires = "0"] = payload.split(".");
  return Number(expires) > now.getTime() / 1000 ? fileId : undefined;
}
