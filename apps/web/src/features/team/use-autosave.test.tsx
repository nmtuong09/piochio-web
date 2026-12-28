// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type AutosaveResult, useAutosave } from "./use-autosave";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const setup = (results: AutosaveResult[]) => {
  const state = { text: "cũ" };
  const save = vi.fn(async () => results.shift() ?? ("saved" as const));
  renderHook(() => useAutosave(true, () => state.text, save));
  return { state, save, wait: (ticks: number) => vi.advanceTimersByTimeAsync(ticks * 10_000) };
};

test("mất mạng thì lần sau gửi lại dù không gõ thêm; lưu được rồi thì thôi", async () => {
  const { state, save, wait } = setup([
    { message: "Mất mạng", retry: true },
    { message: "Mất mạng", retry: true },
  ]);
  await wait(1);
  expect(save).not.toHaveBeenCalled();
  state.text = "mới";
  await wait(3);
  expect(save).toHaveBeenCalledTimes(3);
  await wait(3);
  expect(save).toHaveBeenCalledTimes(3);
});

test("bị từ chối thì không gửi lặp, đợi đổi nội dung", async () => {
  const { state, save, wait } = setup([{ message: "Có người vừa sửa", retry: false }]);
  state.text = "mới";
  await wait(4);
  expect(save).toHaveBeenCalledTimes(1);
  state.text = "mới hơn";
  await wait(1);
  expect(save).toHaveBeenCalledTimes(2);
});
