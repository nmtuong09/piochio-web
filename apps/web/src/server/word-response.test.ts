import { expect, test } from "vitest";
import { wordResponse } from "./word-response";

const nameOf = (name: string) =>
  decodeURIComponent(
    wordResponse(new Uint8Array(), name).headers.get("Content-Disposition")?.split("UTF-8''")[1] ??
      "",
  );

test("tên file cắt ở 80 ký tự, không cắt đôi biểu tượng cảm xúc", () => {
  expect(nameOf(`${"a".repeat(79)}😀b`)).toBe(`${"a".repeat(79)}😀.docx`);
  expect(nameOf("Đề: 1/2")).toBe("Đề 1 2.docx");
  expect(nameOf("a\ud83d")).toBe("a\ufffd.docx");
});
