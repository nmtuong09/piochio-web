import { createServer, type Server, type Socket } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { smtpEmailSender } from "./smtp.ts";

let server: Server;
let port = 0;
let received = "";
let refuse = false;

/** Máy chủ thư giả, đủ để nhận một thư. */
function talk(socket: Socket) {
  let data = false;
  socket.write("220 gia\r\n");
  socket.on("data", (chunk) => {
    const text = chunk.toString();
    if (data) {
      received += text;
      if (!received.includes("\r\n.\r\n")) return;
      data = false;
      return void socket.write("250 ok\r\n");
    }
    if (/^DATA/i.test(text)) {
      data = true;
      return void socket.write("354 go\r\n");
    }
    if (/^RCPT/i.test(text) && refuse) return void socket.write(`550 khong co ${text}`);
    socket.write(/^QUIT/i.test(text) ? "221 bye\r\n" : "250 ok\r\n");
  });
}

beforeAll(async () => {
  server = createServer(talk);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  port = (server.address() as { port: number }).port;
});
afterAll(() => void server.close());

const sender = () => smtpEmailSender({ host: "127.0.0.1", port, from: "trang@example.com" });

test("gửi đúng người nhận, tiêu đề một dòng", async () => {
  await sender().send({ to: "a@example.com", subject: "Chu\nde", text: "noi dung" });
  expect(received).toContain("To: a@example.com");
  expect(received).toContain("Subject: Chu de");
  expect(received).toContain("noi dung");
});

test("lỗi gửi không lộ địa chỉ người nhận", async () => {
  refuse = true;
  const failed = await sender()
    .send({ to: "rieng.tu@example.com", subject: "x", text: "x" })
    .then(
      () => "",
      (error: Error) => error.message,
    );
  expect(failed).toContain("Gửi email hỏng");
  expect(failed).not.toContain("rieng.tu");
});
