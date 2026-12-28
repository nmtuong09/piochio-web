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
