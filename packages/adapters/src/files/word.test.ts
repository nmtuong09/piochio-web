import { inflateRawSync } from "node:zlib";
import { AI_NOTE, type ExamDoc, mixExam } from "@piochio/contracts";
import { describe, expect, test } from "vitest";
import { examDocx, mixedExamDocx, preschoolDocx } from "./word.ts";

/** Lấy một tệp trong file docx (là một file zip), đọc theo mục lục ở cuối. */
function entry(zip: Buffer, name: string) {
  const end = zip.lastIndexOf(Buffer.from("PK\x05\x06"));
  let at = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i += 1) {
    const nameLength = zip.readUInt16LE(at + 28);
    if (zip.toString("utf8", at + 46, at + 46 + nameLength) === name) {
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + zip.readUInt32LE(at + 20));
      return (zip.readUInt16LE(at + 10) ? inflateRawSync(data) : data).toString("utf8");
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error(`Không có ${name}`);
}

const choice = {
  question: "Khai triển (x + 1)² được gì?",
  options: ["x² + 2x + 1", "x² + 1", "x² - 1", "2x + 2"],
  answer: 0,
  level: "Nhận biết",
};
const essay = {
  question: "Rút gọn (x + 2)² - x².",
  solution: "LỜI GIẢI MẪU",
  marking: "CÁCH CHẤM MẪU",
  level: "Vận dụng",
};
const exam: ExamDoc = {
  heading: "ĐỀ KIỂM TRA 15 PHÚT",
  scope: "Hằng đẳng thức",
  subject: "Toán",
  grade: "8",
  level: "Cân bằng",
  choices: [choice],
  essays: [essay],
};
const xml = async (doc: ExamDoc) => entry(Buffer.from(await examDocx(doc)), "word/document.xml");

describe("file Word của đề", () => {
  test("FR-DE-03: đáp án nằm sau ngắt trang, trang đề không lộ, giữ số mũ, có dòng AI", async () => {
    const [questions = "", answers = ""] = (await xml(exam)).split('w:type="page"');
    expect(questions).toContain("(x + 1)²");
    expect(questions).not.toMatch(/LỜI GIẢI MẪU|CÁCH CHẤM MẪU|Đáp án/);
    expect(answers).toContain("Đáp án và cách chấm");
    expect(answers).toContain("LỜI GIẢI MẪU");
    expect(answers).toContain(AI_NOTE);
  });

  test("FR-DE-03: đề chỉ trắc nghiệm hoặc chỉ tự luận không sinh phần thừa", async () => {
    const onlyChoices = await xml({ ...exam, essays: [] });
    expect(onlyChoices).toContain("Phần trắc nghiệm (10 điểm)");
    expect(onlyChoices).not.toMatch(/Phần tự luận|Lời giải/);
    const onlyEssays = await xml({ ...exam, choices: [] });
    expect(onlyEssays).toContain("Phần tự luận (10 điểm)");
    expect(onlyEssays).not.toContain("Phần trắc nghiệm");
  });
});

describe("bộ mã đề và bản tự soạn", () => {
  const text = async (bytes: Promise<Uint8Array>) =>
    entry(Buffer.from(await bytes), "word/document.xml");

  test("mỗi mã một trang đề, đáp án của các mã ở cuối, không lộ trên trang đề", async () => {
    const mixed = mixExam(exam, 2, true);
    const pages = (await text(mixedExamDocx(exam, mixed))).split('w:type="page"');
    expect(pages).toHaveLength(3);
    expect(pages[0]).toContain("Mã đề: 101");
    expect(pages[1]).toContain("Mã đề: 102");
    expect(pages.slice(0, 2).join()).not.toMatch(/LỜI GIẢI MẪU|Đáp án/);
    expect(pages[2]).toContain("Mã 102");
    expect(pages[2]).toContain("LỜI GIẢI MẪU");
  });

  test("bản tự soạn không gắn lời nhắc AI", async () => {
    expect(await text(examDocx({ ...exam, manual: true }))).not.toContain(AI_NOTE);
  });
});

test("kế hoạch mầm non có đủ ba phần, không gắn lời nhắc AI", async () => {
  const bytes = await preschoolDocx({
    title: "Bé làm quen số 5",
    area: "Nhận thức",
    age: "4 đến 5 tuổi",
    minutes: "20",
    knowledge: "KIẾN THỨC MẪU",
    skills: "",
    attitude: "",
    preparation: "",
    opening: "",
    main: "TRỌNG TÂM MẪU",
    closing: "",
  });
  const text = entry(Buffer.from(bytes), "word/document.xml");
  for (const part of ["Bé làm quen số 5", "Mục đích", "Chuẩn bị", "Tiến hành", "TRỌNG TÂM MẪU"]) {
    expect(text).toContain(part);
  }
  expect(text).not.toContain(AI_NOTE);
});
