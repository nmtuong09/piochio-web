// @vitest-environment jsdom
import { draftKey } from "@piochio/contracts";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SignOut } from "./account-actions";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {}, refresh: () => {} }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("FR-MSB-01: đăng xuất thì nháp bị xóa khỏi trình duyệt", async () => {
  localStorage.setItem(draftKey("gv-1", "lesson"), JSON.stringify({ ten: "Bài cũ" }));
  vi.stubGlobal("fetch", async () => new Response("{}"));
  render(<SignOut />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
  });
  expect(localStorage.getItem(draftKey("gv-1", "lesson"))).toBeNull();
});
