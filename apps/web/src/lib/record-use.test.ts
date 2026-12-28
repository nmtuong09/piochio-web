// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { recordUse } from "./record-use";

afterEach(() => vi.unstubAllGlobals());

test("BR-09: bấm nhanh thì gửi lần lượt, lần sau chờ lần trước trả lời", async () => {
  const answers: (() => void)[] = [];
  const send = vi.fn(() => new Promise<void>((resolve) => answers.push(resolve)));
  vi.stubGlobal("fetch", send);
  const item = { id: "1", slug: "a" };
  recordUse(item);
  recordUse(item);
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(send).toHaveBeenCalledTimes(1);
  answers[0]?.();
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
});
