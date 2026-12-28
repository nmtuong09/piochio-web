// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { track } from "./track";

afterEach(() => {
  window.gtag = undefined;
  vi.restoreAllMocks();
});

test("FR-QT-03: không có công cụ đo (bị chặn hoặc chưa bật) thì không lỗi", () => {
  window.gtag = undefined;
  vi.spyOn(console, "info").mockImplementation(() => {});
  expect(() => track("item_try", { item_id: "1" })).not.toThrow();
});

test("FR-QT-03: có công cụ đo thì chỉ gửi tên sự kiện và mã", () => {
  const sent = vi.fn();
  window.gtag = sent;
  history.replaceState(null, "", "/blog/bai?q=tu-khoa");
  track("share", { post_id: "p1", channel: "zalo" });
  expect(sent).toHaveBeenCalledWith("set", {
    page_location: `${location.origin}/blog/bai`,
    page_referrer: "",
  });
  expect(sent).toHaveBeenCalledWith("event", "share", { post_id: "p1", channel: "zalo" });
});
