import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readText, wordText } from "./read-text";

/** Gói zip một tệp, nén deflate như Word làm. */
function zip(name: string, content: string) {
  const data = deflateRawSync(Buffer.from(content));
  const header = (size: number, signature: number) => {
    const bytes = Buffer.alloc(size);
    bytes.writeUInt32LE(signature, 0);
    return bytes;
  };
  const local = header(30, 0x04034b50);
  local.writeUInt16LE(name.length, 26);
  const central = header(46, 0x02014b50);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt16LE(name.length, 28);
  const before = Buffer.concat([local, Buffer.from(name), data]);
  const directory = Buffer.concat([central, Buffer.from(name)]);
  const end = header(22, 0x06054b50);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(before.length, 16);
  return new Blob([Buffer.concat([before, directory, end])]);
}

const xml =
  '<w:document><w:body><w:p><w:r><w:t>Bài 9</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">x &lt; 2 </w:t></w:r></w:p></w:body></w:document>';

describe("đọc tài liệu nguồn", () => {
  it("lấy chữ từng đoạn trong tệp Word", async () => {
    expect(wordText(xml)).toBe("Bài 9\nx < 2");
    expect(await readText("Bai.DOCX", zip("word/document.xml", xml))).toBe("Bài 9\nx < 2");
  });

  it("đọc tệp chữ, bỏ qua tệp loại khác hoặc hỏng", async () => {
    expect(await readText("a.txt", new Blob(["  nội dung "]))).toBe("nội dung");
    expect(await readText("a.pdf", new Blob(["%PDF"]))).toBeNull();
    expect(await readText("a.docx", new Blob(["không phải zip"]))).toBeNull();
  });
});
