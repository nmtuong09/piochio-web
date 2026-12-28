import { zodResolver } from "@hookform/resolvers/zod";
import { type ExamValues, examSchema, SUBJECTS, type Subject } from "@piochio/contracts";
import {
  type ExamChoice,
  type ExamEssay,
  examChoices,
  examEssays,
  fakeAi,
} from "../../../mock/ai-results";
import type { ToolDef } from "../tool-def";

export const EXAM_TYPES = {
  "15 phút": "15 phút",
  "45 phút": "45 phút",
  "Phiếu ôn tập": "Phiếu ôn tập",
};
export const EXAM_LEVELS = { de: "Nhiều câu dễ", vua: "Cân bằng", kho: "Nhiều câu khó" };

export type Exam = {
  heading: string;
  scope: string;
  subject: string;
  grade: string;
  level: string;
  choices: ExamChoice[];
  essays: ExamEssay[];
};

const sample = (values: ExamValues): Exam => ({
  heading:
    values.loai === "Phiếu ôn tập"
      ? "PHIẾU ÔN TẬP"
      : `ĐỀ KIỂM TRA ${values.loai.toLocaleUpperCase("vi")}`,
  scope: values.pv || "Ba hằng đẳng thức đầu",
  subject: SUBJECTS[values.mon as Subject] ?? "Toán",
  grade: values.lop || "8",
  level: EXAM_LEVELS[values.muc as keyof typeof EXAM_LEVELS] ?? EXAM_LEVELS.vua,
  choices: examChoices.slice(0, Number(values.tn)),
  essays: examEssays.slice(0, Number(values.tl)),
});

const intro = "/cho/soan-de";

export const examTool: ToolDef<ExamValues, Exam> = {
  key: "exam",
  resolver: zodResolver(examSchema),
  defaults: { mon: "", lop: "", loai: "15 phút", pv: "", tn: "6", tl: "2", muc: "vua", nd: "" },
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
    "Bấm vào chữ để sửa. Trang chưa lưu đề, nên tải file Word trước khi rời đi.",
  ],
  editLabel: "Sửa yêu cầu",
  wordNote: "Đề và đáp án ở hai trang riêng. Tải và sửa không mất lượt.",
  documentClass: "giaoan dekt",
  guest: {
    title: "Đăng nhập để soạn đề",
    text: "Mỗi thầy cô có 5 lượt miễn phí mỗi tuần, dùng chung cho soạn giáo án và soạn đề.",
  },
  generate: (values) => fakeAi(sample(values)),
  sample,
};
