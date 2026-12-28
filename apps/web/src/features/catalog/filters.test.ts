import { describe, expect, it } from "vitest";
import { marketHref, parseFilters, topicGroups } from "./filters";

describe("bộ lọc chợ", () => {
  it("đọc địa chỉ, bỏ mã lạ", () => {
    const filters = parseFilters({ cap: "thcs,abc", mon: ["toan", "ly"], trang: "-3", sap: "x" });
    expect(filters).toMatchObject({ cap: ["thcs"], mon: ["toan", "ly"], trang: 1, sap: "" });
  });
  it("ghi lại địa chỉ đúng tên tham số", () => {
    expect(marketHref(parseFilters({ cap: "thcs", "muc-dich": "on", trang: "2" }))).toBe(
      "/cho?cap=thcs&muc-dich=on&trang=2",
    );
    expect(marketHref({})).toBe("/cho");
  });
  it("ẩn Môn hoặc Lĩnh vực theo cấp", () => {
    expect(topicGroups(["mam-non"])).toEqual({ showSubjects: false, showAreas: true });
    expect(topicGroups(["thcs"])).toEqual({ showSubjects: true, showAreas: false });
    expect(topicGroups(["mam-non", "thcs"])).toEqual({ showSubjects: true, showAreas: true });
  });
});
