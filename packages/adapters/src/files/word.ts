/** Xuất Word cho giáo án và đề (kế hoạch 8.6, 8.7). */
import {
  AI_NOTE,
  type ExamDoc,
  examPoints,
  formatPoints,
  type LessonDoc,
  type MixedExam,
  type PreschoolDoc,
} from "@piochio/contracts";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  type ParagraphChild,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

const LETTERS = "ABCD";
const PARTS = ["a) Mục tiêu", "b) Nội dung", "c) Sản phẩm", "d) Tổ chức thực hiện"];

/** Chữ nhiều dòng: mỗi dòng xuống hàng trong cùng đoạn. */
const runs = (text: string, options: { bold?: boolean } = {}): TextRun[] =>
  text.split("\n").map((part, i) => new TextRun({ ...options, text: part, break: i ? 1 : 0 }));

const p = (children: ParagraphChild[] | string, options: { center?: boolean } = {}) =>
  new Paragraph({
    children: typeof children === "string" ? runs(children) : children,
    spacing: { after: 120 },
    ...(options.center && { alignment: AlignmentType.CENTER }),
  });
const bold = (text: string, center = false) => p(runs(text, { bold: true }), { center });
const heading = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) =>
  new Paragraph({ text, heading: level });
const note = () => p([new TextRun({ text: AI_NOTE, italics: true })]);

const table = (rows: string[][], widths: number[]) =>
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: widths,
    rows: rows.map(
      (cells, row) =>
        new TableRow({
          tableHeader: row === 0,
          children: cells.map(
            (text, i) =>
              new TableCell({
                width: { size: widths[i] ?? 0, type: WidthType.DXA },
                margins: { top: 60, bottom: 60, left: 100, right: 100 },
                children: [new Paragraph({ children: runs(text, { bold: row === 0 }) })],
              }),
          ),
        }),
    ),
  });

const pack = async (children: (Paragraph | Table)[]): Promise<Uint8Array> =>
  Packer.toBuffer(
    new Document({
      styles: { default: { document: { run: { font: "Times New Roman", size: 26 } } } },
      sections: [{ children }],
    }),
  );

export function lessonDocx(plan: LessonDoc) {
  return pack([
    bold("KẾ HOẠCH BÀI DẠY", true),
    heading(plan.title, HeadingLevel.HEADING_1),
    table(
      [
        ["Môn", "Lớp", "Thời gian"],
        [plan.subject, plan.grade, `${plan.periods} tiết`],
      ],
      [3600, 2200, 3200],
    ),
    heading("I. Mục tiêu", HeadingLevel.HEADING_2),
    ...plan.goals.flatMap(([name, text]) => [heading(name, HeadingLevel.HEADING_3), p(text)]),
    heading("II. Thiết bị dạy học và học liệu", HeadingLevel.HEADING_2),
    p(plan.equipment),
    heading("III. Tiến trình dạy học", HeadingLevel.HEADING_2),
    ...plan.activities.flatMap(([name = "", ...parts]) => [
      heading(name, HeadingLevel.HEADING_3),
      ...parts.map((text, i) => p([...runs(`${PARTS[i]}: `, { bold: true }), ...runs(text)])),
    ]),
    ...(plan.manual ? [] : [note()]),
  ]);
}

type Block = Paragraph | Table;
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

/** Trang đề: tiêu đề, trắc nghiệm, tự luận. `code` là mã đề khi trộn. */
function questionsOf(exam: ExamDoc, code?: string): Paragraph[] {
  const points = examPoints(exam.choices.length, exam.essays.length);
  const questions: Paragraph[] = [
    bold(exam.heading, true),
    heading(exam.scope, HeadingLevel.HEADING_1),
    p(`Môn ${exam.subject}, lớp ${exam.grade}.`, { center: true }),
    ...(code ? [bold(`Mã đề: ${code}`, true)] : []),
  ];
  if (exam.choices.length) {
    questions.push(
      heading(`Phần trắc nghiệm (${formatPoints(points.choice)} điểm)`, HeadingLevel.HEADING_2),
    );
    exam.choices.forEach((item, i) => {
      questions.push(
        p([...runs(`Câu ${i + 1}. `, { bold: true }), ...runs(item.question)]),
        ...item.options.map((option, j) => p(`${LETTERS[j]}. ${option}`)),
      );
    });
  }
  if (exam.essays.length) {
    questions.push(
      heading(`Phần tự luận (${formatPoints(points.essay)} điểm)`, HeadingLevel.HEADING_2),
    );
    exam.essays.forEach((item, i) => {
      const worth = formatPoints(points.essays[i] ?? 0);
      const n = exam.choices.length + i + 1;
      questions.push(
        p([...runs(`Câu ${n} (${worth} điểm). `, { bold: true }), ...runs(item.question)]),
      );
    });
  }
  return questions;
}

function essayAnswers(exam: ExamDoc): Block[] {
  if (!exam.essays.length) return [];
  const points = examPoints(exam.choices.length, exam.essays.length);
  return [
    p(""),
    table(
      [
        ["Câu", "Lời giải", "Cách chấm", "Điểm"],
        ...exam.essays.map((item, i) => [
          String(exam.choices.length + i + 1),
          item.solution,
          item.marking,
          formatPoints(points.essays[i] ?? 0),
        ]),
      ],
      [900, 3900, 3200, 1000],
    ),
  ];
}

const answersTitle = () => [pageBreak(), heading("Đáp án và cách chấm", HeadingLevel.HEADING_1)];
const footer = (exam: ExamDoc) => (exam.manual ? [] : [note()]);

export function examDocx(exam: ExamDoc) {
  const points = examPoints(exam.choices.length, exam.essays.length);
  const choices = exam.choices.length
    ? [
        table(
          [
            ["Câu", "Đáp án", "Điểm", "Mức"],
            ...exam.choices.map((item, i) => [
              String(i + 1),
              LETTERS[item.answer] ?? "",
              formatPoints(points.choices[i] ?? 0),
              item.level,
            ]),
          ],
          [1500, 1800, 1800, 3900],
        ),
      ]
    : [];
  return pack([
    ...questionsOf(exam),
    ...answersTitle(),
    ...choices,
    ...essayAnswers(exam),
    ...footer(exam),
  ]);
}

/** Bộ mã đề trong một file: mỗi mã bắt đầu trang mới, đáp án của mọi mã gom ở cuối. */
export function mixedExamDocx(exam: ExamDoc, mixed: MixedExam[]) {
  const points = examPoints(exam.choices.length, exam.essays.length);
  const width = Math.floor(7000 / Math.max(1, mixed.length));
  return pack([
    ...mixed.flatMap((one, i) => [
      ...(i ? [pageBreak()] : []),
      ...questionsOf({ ...exam, choices: one.choices }, one.code),
    ]),
    ...answersTitle(),
    table(
      [
        ["Câu", ...mixed.map((one) => `Mã ${one.code}`), "Điểm"],
        ...exam.choices.map((_, i) => [
          String(i + 1),
          ...mixed.map((one) => LETTERS[one.choices[i]?.answer ?? -1] ?? ""),
          formatPoints(points.choices[i] ?? 0),
        ]),
      ],
      [900, ...mixed.map(() => width), 1100],
    ),
    ...essayAnswers(exam),
    ...footer(exam),
  ]);
}

export function preschoolDocx(plan: PreschoolDoc) {
  const part = (name: string, text: string) => [heading(name, HeadingLevel.HEADING_3), p(text)];
  return pack([
    bold("KẾ HOẠCH HOẠT ĐỘNG", true),
    heading(plan.title, HeadingLevel.HEADING_1),
    table(
      [
        ["Lĩnh vực", "Độ tuổi", "Thời gian"],
        [plan.area, plan.age, `${plan.minutes} phút`],
      ],
      [4200, 2400, 2400],
    ),
    heading("I. Mục đích, yêu cầu", HeadingLevel.HEADING_2),
    ...part("1. Kiến thức", plan.knowledge),
    ...part("2. Kỹ năng", plan.skills),
    ...part("3. Thái độ", plan.attitude),
    heading("II. Chuẩn bị", HeadingLevel.HEADING_2),
    p(plan.preparation),
    heading("III. Tiến hành", HeadingLevel.HEADING_2),
    ...part("1. Gây hứng thú", plan.opening),
    ...part("2. Hoạt động trọng tâm", plan.main),
    ...part("3. Kết thúc", plan.closing),
  ]);
}
