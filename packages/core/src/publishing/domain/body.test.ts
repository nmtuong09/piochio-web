import { youtubeId } from "@piochio/contracts";
import { describe, expect, it } from "vitest";
import { canSeePost, cleanBody } from "./body.ts";

describe("FR-BL-01: ai xem được bài", () => {
  it("bài nháp và đã ẩn chỉ thành viên nhóm xem được", () => {
    for (const status of ["draft", "hidden"] as const) {
      expect(canSeePost(status, { kind: "guest" })).toBe(false);
      expect(canSeePost(status, { kind: "teacher" })).toBe(false);
      expect(canSeePost(status, { kind: "member" })).toBe(true);
    }
    expect(canSeePost("published", { kind: "guest" })).toBe(true);
  });
});

const text = (value: string, marks?: unknown[]) => ({ type: "text", text: value, marks });
const link = (href: string) => [{ type: "link", attrs: { href } }];

describe("FR-BL-04: nội dung bài được lọc", () => {
  it("bỏ thẻ lạ, thuộc tính lạ và link nguy hiểm, giữ chữ", () => {
    const { body } = cleanBody({
      type: "doc",
      content: [
        { type: "script", content: [text("alert(1)")] },
        { type: "heading", attrs: { level: 1, onclick: "x" }, content: [text("Đề mục")] },
        {
          type: "paragraph",
          content: [
            text("a", link("javascript:alert(1)")),
            text("b", link("//evil.example")),
            text("c", link("http://evil.example")),
            text("d", link("/cho")),
          ],
        },
        { type: "image", attrs: { src: "https://evil.example/x.png" } },
        { type: "youtube", attrs: { videoId: '"><script>' } },
      ],
    });
    expect(body.content).toEqual([
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Đề mục" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "a" },
          { type: "text", text: "b" },
          { type: "text", text: "c" },
          { type: "text", text: "d", marks: link("/cho") },
        ],
      },
    ]);
  });

  it("chỉ nhận video YouTube", () => {
    const id = "abcdefghijk";
    expect(youtubeId(`https://www.youtube.com/watch?v=${id}&t=3`)).toBe(id);
    expect(youtubeId(`https://youtu.be/${id}`)).toBe(id);
    expect(youtubeId(`https://m.youtube.com/shorts/${id}`)).toBe(id);
    expect(youtubeId(`https://youtube.com.evil.example/watch?v=${id}`)).toBeNull();
    expect(youtubeId(`http://youtube.com/watch?v=${id}`)).toBeNull();
    expect(youtubeId("không phải link")).toBeNull();
  });
});
