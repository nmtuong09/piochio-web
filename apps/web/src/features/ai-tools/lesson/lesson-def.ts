import { zodResolver } from "@hookform/resolvers/zod";
import { type LessonValues, lessonSchema, SUBJECTS, type Subject } from "@piochio/contracts";
import { fakeAi, type LessonSample, lessonSample } from "../../../mock/ai-results";
import type { ToolDef } from "../tool-def";

export type LessonPlan = LessonSample & { subject: string; grade: string; periods: string };

const sample = (values: LessonValues): LessonPlan => ({
  ...lessonSample,
  title: values.ten || lessonSample.title,
  subject: SUBJECTS[values.mon as Subject] ?? "Toán",
  grade: values.lop || "8",
  periods: values.tiet || "1",
});

const intro = "/cho/ke-hoach-bai-day-thcs";

export const lessonTool: ToolDef<LessonValues, LessonPlan> = {
  key: "lesson",
  resolver: zodResolver(lessonSchema),
  defaults: { mon: "", lop: "", sach: "", tiet: "1", ten: "", nd: "" },
  trail: [
    { label: "Công cụ AI", href: "/cong-cu" },
    { label: "Mẫu soạn kế hoạch bài dạy THCS", href: intro },
  ],
  title: "Soạn kế hoạch bài dạy THCS",
  intro:
    "Điền thông tin bài. AI soạn bản nháp theo khung Công văn 5512, thầy cô sửa rồi tải file Word.",
  submitLabel: "Soạn kế hoạch bài dạy",
  runningTitle: "Đang soạn bài",
  resultTitle: "Bản nháp đã soạn xong",
  warning: [
    "Thầy cô kiểm tra lại kiến thức trước khi dùng.",
    "Bấm vào chữ để sửa. Trang chưa lưu bài, nên tải file Word trước khi rời đi.",
  ],
  editLabel: "Sửa thông tin bài",
  wordNote: "Tải và sửa không mất lượt.",
  documentClass: "giaoan",
  guest: {
    title: "Đăng nhập để soạn bài bằng AI",
    text: "Mỗi thầy cô có 5 lượt miễn phí mỗi tuần. Cần tài khoản để trang đếm đúng lượt của từng người.",
  },
  generate: (values) => fakeAi(sample(values)),
  sample,
};
