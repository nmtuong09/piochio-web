import { describe, expect, it } from "vitest";
import { type ItemFormValues, itemGaps, postGaps, titleSlug } from "./team.ts";

const empty: ItemFormValues = {
  type: "app",
  group: "0",
  experiments: "",
  title: "",
  summary: "",
  description: "",
  grades: [],
  subjects: [],
  areas: [],
  purposes: [],
  link: "",
  guide: "",
  ai: "",
  callsAi: "",
  author: "",
  source: "",
  rights: false,
  reviewer: "",
};
const fields = (gaps: { field: string }[]) => gaps.map((gap) => gap.field);

describe("itemGaps", () => {
  it("lưu nháp được khi thiếu mọi thứ, kể cả tên", () => {
    expect(itemGaps(empty, { intent: "draft", needsReviewer: true, otherTitles: [] })).toEqual([]);
  });

  it("liệt kê chỗ thiếu khi đăng", () => {
    const gaps = itemGaps(empty, { intent: "publish", needsReviewer: true, otherTitles: [] });
    expect(fields(gaps)).toEqual([
      "title",
      "summary",
      "grades",
      "purposes",
      "ai",
      "callsAi",
      "author",
      "rights",
      "reviewer",
    ]);
  });

  it("đòi môn hoặc lĩnh vực theo cấp học, không nhận tự xem lại và tên trùng", () => {
    const gaps = itemGaps(
      { ...empty, title: "Đố  vui", grades: ["mam-non", "thcs"], reviewer: "toi" },
      { intent: "publish", needsReviewer: true, otherTitles: ["do vui"] },
    );
    expect(fields(gaps)).toEqual(expect.arrayContaining(["title", "subjects", "areas"]));
    expect(gaps.map((gap) => gap.label)).toContain("Người xem lại phải khác người đăng");
  });

  it("game livestream không cần cấp học", () => {
    const gaps = itemGaps(
      {
        ...empty,
        type: "livestream",
        title: "A",
        summary: "B",
        ai: "0",
        callsAi: "0",
        author: "Nhóm Piochio",
        rights: true,
      },
      { intent: "publish", needsReviewer: false, otherTitles: [] },
    );
    expect(gaps).toEqual([]);
  });
});

describe("postGaps", () => {
  it("bài Hướng dẫn sử dụng phải gắn mục", () => {
    const gaps = postGaps(
      {
        title: "A",
        summary: "B",
        category: "huong-dan",
        item: "",
        body: {},
        ai: "",
        rights: true,
        reviewer: "x",
      },
      { intent: "publish", needsReviewer: true },
    );
    expect(fields(gaps)).toEqual(["item"]);
  });
});

describe("titleSlug", () => {
  it("bỏ dấu và ký tự lạ", () => {
    expect(titleSlug(" Đua thuyền: lớp 8! ")).toBe("dua-thuyen-lop-8");
  });
});
