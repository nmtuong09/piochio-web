import { describe, expect, it } from "vitest";
import { sniffFile } from "./file.ts";

const bytes = (text: string) => new TextEncoder().encode(text);

/** ZIP tối thiểu chỉ có mục lục, đủ để đọc tên file. */
function zip(names: string[]) {
  const central = names.map((name) => {
    const encoded = bytes(name);
    const entry = new Uint8Array(46 + encoded.length);
    const view = new DataView(entry.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(28, encoded.length, true);
    entry.set(encoded, 46);
    return entry;
  });
  const size = central.reduce((sum, entry) => sum + entry.length, 0);
  const file = new Uint8Array(4 + size + 22);
  file.set([0x50, 0x4b, 0x03, 0x04]);
  let at = 4;
  for (const entry of central) {
    file.set(entry, at);
    at += entry.length;
  }
  const view = new DataView(file.buffer);
  view.setUint32(at, 0x06054b50, true);
  view.setUint16(at + 10, names.length, true);
  view.setUint32(at + 16, 4, true);
  return file;
}

describe("FR-ND-01: loại file xét bằng nội dung", () => {
  it("nhận ảnh, PDF, Word, PowerPoint, HTML", () => {
    expect(sniffFile(new Uint8Array([0xff, 0xd8, 0xff, 0]))?.mime).toBe("image/jpeg");
    expect(sniffFile(bytes("%PDF-1.7"))?.extension).toBe("pdf");
    expect(sniffFile(zip(["[Content_Types].xml", "word/document.xml"]))?.extension).toBe("docx");
    expect(sniffFile(zip(["[Content_Types].xml", "ppt/slides/s.xml"]))?.extension).toBe("pptx");
    expect(sniffFile(bytes("\uFEFF<!-- game -->\n<!DOCTYPE html><p>"))?.kind).toBe("app_html");
  });

  it("từ chối SVG, file Office có macro, ZIP thường và file giả đuôi", () => {
    expect(sniffFile(bytes("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(
      sniffFile(zip(["[Content_Types].xml", "word/document.xml", "word/vbaProject.bin"])),
    ).toBeNull();
    expect(sniffFile(zip(["a.txt"]))).toBeNull();
    expect(sniffFile(bytes("MZ day la file chay"))).toBeNull();
  });
});
