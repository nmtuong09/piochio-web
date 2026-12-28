import { describe, expect, it } from "vitest";
import { type ToolEvent, type ToolState, toolReducer } from "./tool-state";

const run = (...events: ToolEvent<string>[]) =>
  events.reduce<ToolState<string>>((state, event) => toolReducer(state, event), { step: "form" });
const submit = (requestId: string): ToolEvent<string> => ({ type: "submit", requestId, at: 1 });

describe("toolReducer", () => {
  it("soạn xong thì có kết quả, sửa thì đánh dấu đã sửa", () => {
    const done = run(submit("a"), { type: "succeeded", requestId: "a", output: "x" });
    expect(done).toEqual({ step: "result", output: "x", edited: false });
    expect(toolReducer(done, { type: "edit", output: "y" })).toEqual({
      step: "result",
      output: "y",
      edited: true,
    });
  });
  it("bỏ kết quả và lỗi mang requestId cũ", () => {
    const events = [submit("a"), { type: "back" } as const, submit("b")];
    const running = run(...events);
    expect(toolReducer(running, { type: "succeeded", requestId: "a", output: "x" })).toBe(running);
    expect(toolReducer(running, { type: "failed", requestId: "a", code: "AI_FAILED" })).toBe(
      running,
    );
  });
  it("đã hủy thì kết quả về sau không được hiện", () => {
    const state = run(
      submit("a"),
      { type: "back" },
      {
        type: "succeeded",
        requestId: "a",
        output: "x",
      },
    );
    expect(state).toEqual({ step: "form" });
  });
  it("đang chạy thì bấm lần nữa không đổi gì", () => {
    expect(run(submit("a"), submit("b"))).toMatchObject({ requestId: "a" });
  });
  it("lỗi thì soạn lại được", () => {
    const failed = run(submit("a"), { type: "failed", requestId: "a", code: "AI_TIMEOUT" });
    expect(failed).toEqual({ step: "failed", code: "AI_TIMEOUT" });
    expect(toolReducer(failed, submit("b"))).toMatchObject({ step: "running", requestId: "b" });
  });
  it("hết lượt thì không soạn được", () => {
    const blocked = run({ type: "blocked", code: "NO_CREDIT", resetAt: "2027-01-04" });
    expect(toolReducer(blocked, submit("a"))).toBe(blocked);
  });
});
