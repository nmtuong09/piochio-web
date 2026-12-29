import { zodResolver } from "@hookform/resolvers/zod";
import {
  type ExamDoc,
  type ExamOutput,
  type ExamValues,
  examSchema,
  SUBJECTS,
  type Subject,
} from "@piochio/contracts";
import { examChoices, examEssays } from "../../../mock/ai-results";
import { callAi } from "../ai-call";
import type { ToolDef } from "../tool-def";
import { MixCodes } from "./mix-codes";

export const EXAM_TYPES = {
  "15 phút": "15 phút",
  "45 phút": "45 phút",
  "Phiếu ôn tập": "Phiếu ôn tập",
};
export const EXAM_LEVELS = { de: "Nhiều câu dễ", vua: "Cân bằng", kho: "Nhiều câu khó" };

export type Exam = ExamDoc;

const head = (values: ExamValues) => ({
  heading:
    values.loai === "Phiếu ôn tập"
      ? "PHIẾU ÔN TẬP"
      : `ĐỀ KIỂM TRA ${values.loai.toLocaleUpperCase("vi")}`,
  scope: values.pv || "Ba hằng đẳng thức đầu",
  subject: SUBJECTS[values.mon as Subject] ?? "Toán",
  grade: values.lop || "8",
  level: EXAM_LEVELS[values.muc as keyof typeof EXAM_LEVELS] ?? EXAM_LEVELS.vua,
});

/** Bản mẫu cho các màn xem thử (`?b=xong`). */
const sample = (values: ExamValues): Exam => ({
  ...head(values),
  choices: examChoices.slice(0, Number(values.tn)),
  essays: examEssays
    .slice(0, Number(values.tl))
    .map((one) => ({ ...one, marking: "Đúng mỗi bước được một phần điểm." })),
});

/** Khung đề trống để tự gõ: đủ số câu đã ghi trong biểu mẫu. */
const blank = (values: ExamValues): Exam => ({
  ...head(values),
  manual: true,
  scope: values.pv,
  level: EXAM_LEVELS[values.muc as keyof typeof EXAM_LEVELS] ?? EXAM_LEVELS.vua,
  choices: Array.from({ length: count(values.tn, 40) }, blankChoice),
  essays: Array.from({ length: count(values.tl, 10) }, blankEssay),
});
const count = (typed: string, max: number) => Math.min(max, Math.max(0, Math.trunc(+typed) || 0));
export const blankChoice = () => ({
  question: "",
  options: ["", "", "", ""],
  answer: 0,
  level: "Nhận biết",
});
export const blankEssay = () => ({ question: "", solution: "", marking: "", level: "Vận dụng" });

const intro = "/cho/soan-de";

export const examTool: ToolDef<ExamValues, Exam> = {
  key: "exam",
  resolver: zodResolver(examSchema),
  defaults: {
    mon: "",
    lop: "",
    loai: "15 phút",
    pv: "",
    tn: "6",
    tl: "2",
    muc: "vua",
    nd: "",
    nguon: [],
  },
  trail: [
    { label: "Công cụ AI", href: "/cong-cu" },
    { label: "Soạn đề kiểm tra", href: intro },
  ],
  title: "Soạn đề kiểm tra",
  intro: "Chọn phạm vi và số câu. AI soạn đề kèm đáp án, thầy cô sửa rồi tải file Word.",
  submitLabel: "Soạn đề",
  runningTitle: "Đang soạn đề",
  resultTitle: "Đề đã soạn xong",
  warning: [
    "Thầy cô giải lại từng câu trước khi phát.",
    "Bấm vào chữ để sửa. Lưu vào Bài của tôi để mở lại sau.",
  ],
  editLabel: "Sửa yêu cầu",
  wordNote: "Đề và đáp án ở hai trang riêng. Tải và sửa không mất lượt.",
  documentClass: "giaoan dekt",
  guest: {
    title: "Đăng nhập để soạn đề",
    text: "Mỗi thầy cô có 5 lượt miễn phí mỗi tuần, dùng chung cho soạn giáo án và soạn đề.",
  },
  generate: async (values, signal) => ({
    ...head(values),
    ...((await callAi("exam", values, signal)) as ExamOutput),
  }),
  wordPath: "/api/exam/docx",
  sample,
  save: "exam",
  blank: { fields: ["mon", "lop"], make: blank },
  extra: (exam) => <MixCodes exam={exam} />,
};
