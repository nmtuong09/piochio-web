import { expect, test } from "vitest";
import { canOpenItem, canSeeItem } from "./access.ts";

const guest = { kind: "guest" } as const;
const teacher = { kind: "teacher" } as const;
const member = { kind: "member" } as const;

test("FR-CHO-04: nháp chỉ thành viên nhóm xem được", () => {
  expect(canSeeItem("draft", guest)).toBe(false);
  expect(canSeeItem("draft", teacher)).toBe(false);
  expect(canSeeItem("draft", member)).toBe(true);
  expect(canSeeItem("hidden", guest)).toBe(true);
});

test("FR-CHO-05: chỉ mở được ứng dụng đang đăng, hoặc bản nháp với thành viên nhóm", () => {
  expect(canOpenItem({ type: "app", status: "published" }, guest)).toBe(true);
  expect(canOpenItem({ type: "app", status: "draft" }, guest)).toBe(false);
  expect(canOpenItem({ type: "app", status: "draft" }, member)).toBe(true);
  expect(canOpenItem({ type: "app", status: "hidden" }, member)).toBe(false);
  expect(canOpenItem({ type: "material", status: "published" }, guest)).toBe(false);
});
