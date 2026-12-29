import nodemailer from "nodemailer";
import type { EmailSender } from "./outbox.ts";

export type SmtpConfig = {
  host: string;
  port: number;
  user?: string | undefined;
  password?: string | undefined;
  from: string;
};

const LOCAL = ["localhost", "127.0.0.1"];

/** Gửi thật qua SMTP. Ngoài máy này thì bắt buộc mã hóa: cổng 465 từ đầu, cổng khác qua STARTTLS. */
export function smtpEmailSender({ host, port, user, password, from }: SmtpConfig): EmailSender {
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && !LOCAL.includes(host),
    ...(user && { auth: { user, pass: password ?? "" } }),
    connectionTimeout: 20_000,
    socketTimeout: 30_000,
  });
  return {
    async send({ to, subject, text }) {
      try {
        await transport.sendMail({ from, to, subject: subject.replace(/\s+/g, " "), text });
      } catch (error) {
        // Lời lỗi của máy chủ thư hay kèm địa chỉ người nhận, nên chỉ giữ mã lỗi.
        const { code, responseCode } = error as { code?: string; responseCode?: number };
        throw new Error(`Gửi email hỏng (${code ?? "không rõ"} ${responseCode ?? ""})`.trim());
      }
    },
  };
}
