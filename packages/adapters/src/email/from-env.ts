import { type EmailSender, outboxEmailSender } from "./outbox.ts";
import { smtpEmailSender } from "./smtp.ts";

/** Chọn cách gửi theo `.env`. Thiếu biến thì dừng ngay lúc khởi động, không để thư rơi mất. */
export function emailSender(
  env: {
    EMAIL_DRIVER: "outbox" | "smtp";
    SMTP_HOST?: string | undefined;
    SMTP_PORT: number;
    SMTP_USER?: string | undefined;
    SMTP_PASSWORD?: string | undefined;
    MAIL_FROM?: string | undefined;
  },
  outboxDir: string,
): EmailSender {
  if (env.EMAIL_DRIVER === "outbox") return outboxEmailSender(outboxDir);
  if (!env.SMTP_HOST || !env.MAIL_FROM) {
    throw new Error("EMAIL_DRIVER=smtp thì phải có SMTP_HOST và MAIL_FROM trong .env.");
  }
  return smtpEmailSender({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    password: env.SMTP_PASSWORD,
    from: env.MAIL_FROM,
  });
}
