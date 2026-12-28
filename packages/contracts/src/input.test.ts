import { describe, expect, test } from "vitest";
import { examSchema, lessonSchema, videoSchema } from "./ai-tools.ts";
import { commentSchema } from "./community.ts";

const comment = (text: string) => commentSchema.safeParse({ text }).success;

describe("FR-BL-05: bình luận không nhận link", () => {
  test.each([
    "https://a.b",
    "xem abc.com nhé",
    "bit.ly/abc",
    "zalo.me/g/abc",
    "youtu.be/abc",
    "t.me/abc",
  ])("%s", (text) => expect(comment(text)).toBe(false));
  test.each([
    "Bài hay quá.Cảm ơn thầy",
    "Đi 40 km/h, v.v.",
    "Chương 1.2/trang 5",
    "3/4 lớp làm được",
  ])("chữ thường: %s", (text) => expect(comment(text)).toBe(true));
});

describe("ô nhập của công cụ AI", () => {
  const exam = { mon: "toan", lop: "8", loai: "15 phút", pv: "x", muc: "vua", nd: "" };
  const lesson = { mon: "toan", lop: "8", sach: "a", tiet: "1", ten: "Bài", nd: "" };
  const film = { ten: "A", nd: "b", kieu: "giay", khung: "", dai: "", giong: "", duyet: true };

  test("số câu, số tiết phải là số nguyên", () => {
    expect(examSchema.safeParse({ ...exam, tn: "6", tl: "2" }).success).toBe(true);
    for (const tn of ["6.5", "1e1", "-1", "41", ""]) {
      expect(examSchema.safeParse({ ...exam, tn, tl: "2" }).success).toBe(false);
    }
    expect(lessonSchema.safeParse({ ...lesson, tiet: "1.5" }).success).toBe(false);
  });
  test("chữ quá dài thì báo ở ô, không đợi tới database", () => {
    expect(lessonSchema.safeParse({ ...lesson, ten: "a".repeat(201) }).success).toBe(false);
    expect(videoSchema.safeParse(film).success).toBe(true);
    expect(videoSchema.safeParse({ ...film, ten: "a".repeat(81) }).success).toBe(false);
  });
});

describe("ô bắt buộc của mẫu soạn bài và soạn đề", () => {
  const fields = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
    result.error?.issues.map((issue) => String(issue.path[0])).sort() ?? [];
  const blank = { mon: "", lop: "", nd: "" };

  test("FR-MSB-01: bỏ trống thì chỉ rõ từng trường còn thiếu", () => {
    const result = lessonSchema.safeParse({ ...blank, sach: "", tiet: "", ten: "  " });
    expect(fields(result)).toEqual(["lop", "mon", "sach", "ten", "tiet"]);
  });

  test("FR-DE-01: 0 câu cả hai phần thì không gửi được, số câu vượt mức bị chặn", () => {
    const exam = { mon: "toan", lop: "8", loai: "15 phút", pv: "x", muc: "vua", nd: "" };
    const parse = (tn: string, tl: string) => examSchema.safeParse({ ...exam, tn, tl });
    expect(parse("0", "0").error?.issues[0]?.message).toBe("Đề cần ít nhất một câu.");
    for (const [tn, tl] of [
      ["1", "0"],
      ["0", "1"],
      ["40", "10"],
    ] as const) {
      expect(parse(tn, tl).success, `${tn}+${tl}`).toBe(true);
    }
    expect(fields(parse("41", "11"))).toEqual(["tl", "tn"]);
    expect(fields(examSchema.safeParse({ ...exam, pv: "", tn: "6", tl: "2" }))).toEqual(["pv"]);
  });
});
