import { expect, test } from "vitest";
import { nextVideoState } from "./state.ts";

test("FR-PH-01: đi đúng các bước, chuyển sai thì không được", () => {
  expect(nextVideoState("storyboarding", "storyboard_ready")).toBe("waiting_review");
  expect(nextVideoState("storyboarding", "storyboard_skipped")).toBe("rendering");
  expect(nextVideoState("waiting_review", "approve")).toBe("rendering");
  expect(nextVideoState("rendering", "rendered")).toBe("done");
  expect(nextVideoState("done", "revise")).toBe("revising");
  expect(nextVideoState("revising", "revise_failed")).toBe("done");
  for (const [state, event] of [
    ["done", "cancel"],
    ["failed", "approve"],
    ["cancelled", "rendered"],
    ["revising", "cancel"],
    ["waiting_review", "rendered"],
  ] as const) {
    expect(nextVideoState(state, event), `${state} ${event}`).toBeUndefined();
  }
});
