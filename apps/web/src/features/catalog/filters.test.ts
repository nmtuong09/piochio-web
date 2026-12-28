import { describe, expect, it } from "vitest";
import { marketItems } from "../../mock";
import { filterItems, marketHref, paginate, parseFilters, topicGroups } from "./filters";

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
  it("tìm không dấu", () => {
    const found = filterItems(marketItems(), parseFilters({ q: "hang dang thuc" }));
    expect(found.map((item) => item.slug)).toContain("dua-thuyen-hang-dang-thuc");
  });
  it("chia 12 mục một trang và không vượt trang cuối", () => {
    const list = Array.from({ length: 13 }, (_, i) => i);
    expect(paginate(list, 9)).toEqual({ pages: 2, current: 2, rows: [12] });
  });
  it("ẩn Môn hoặc Lĩnh vực theo cấp", () => {
    expect(topicGroups(["mam-non"])).toEqual({ showSubjects: false, showAreas: true });
    expect(topicGroups(["thcs"])).toEqual({ showSubjects: true, showAreas: false });
    expect(topicGroups(["mam-non", "thcs"])).toEqual({ showSubjects: true, showAreas: true });
  });
});
