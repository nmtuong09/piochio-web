import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export type Email = { to: string; subject: string; text: string };
export type EmailSender = { send(email: Email): Promise<void> };

/** Trên máy thì email được ghi ra file, không gửi đi đâu. */
export function outboxEmailSender(dir: string): EmailSender {
  return {
    async send({ to, subject, text }) {
      await mkdir(dir, { recursive: true });
      const header = `To: ${to}\nSubject: ${subject.replace(/\s+/g, " ")}\n`;
      const name = `${new Date().toISOString().replaceAll(":", "-")}-${randomUUID().slice(0, 8)}.txt`;
      await writeFile(join(dir, name), `${header}\n${text}\n`);
    },
  };
}
