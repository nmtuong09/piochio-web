// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { copyText } from "./copy";

const setClipboard = (value: unknown) =>
  Object.defineProperty(navigator, "clipboard", { value, configurable: true });

afterEach(() => {
  setClipboard(undefined);
  Reflect.deleteProperty(document, "execCommand");
});

test("FR-TK-01: trình duyệt thiếu clipboard thì chép kiểu cũ, chép không được thì báo", async () => {
  setClipboard(undefined);
  let copied = "";
  document.execCommand = () => {
    copied = (document.activeElement as HTMLTextAreaElement).value;
    return true;
  };
  expect(await copyText("https://a.test/x")).toBe(true);
  expect(copied).toBe("https://a.test/x");
  expect(document.querySelector("textarea")).toBeNull();

  document.execCommand = () => false;
  expect(await copyText("x")).toBe(false);
});

test("có clipboard thì dùng clipboard", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  setClipboard({ writeText });
  expect(await copyText("x")).toBe(true);
  expect(writeText).toHaveBeenCalledWith("x");
});
