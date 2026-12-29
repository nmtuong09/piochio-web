import { zodResolver } from "@hookform/resolvers/zod";
import {
  type LessonDoc,
  type LessonOutput,
  type LessonValues,
  lessonSchema,
  SUBJECTS,
  type Subject,
} from "@piochio/contracts";
import { lessonSample } from "../../../mock/ai-results";
import { callAi } from "../ai-call";
import type { ToolDef } from "../tool-def";

export type LessonPlan = LessonDoc;

const head = (values: LessonValues) => ({
  subject: SUBJECTS[values.mon as Subject] ?? "Toán",
  grade: values.lop || "8",
  periods: values.tiet || "1",
});

/** Bản mẫu cho các màn xem thử (`?b=xong`). */
const sample = (values: LessonValues): LessonPlan => ({
  ...(lessonSample as Pick<LessonPlan, "goals" | "equipment" | "activities">),
  title: values.ten || lessonSample.title,
  ...head(values),
});

const ACTIVITIES = ["Mở đầu", "Hình thành kiến thức mới", "Luyện tập", "Vận dụng"];

function toPlan(values: LessonValues, output: LessonOutput): LessonPlan {
  return {
    title: output.title,
    ...head(values),
    goals: [
      ["1. Kiến thức", output.goals.knowledge],
      ["2. Năng lực", output.goals.ability],
      ["3. Phẩm chất", output.goals.quality],
    ],
    equipment: output.equipment,
    activities: output.activities.map((one, i) => [
      `Hoạt động ${i + 1}: ${ACTIVITIES[i]}`,
      one.goal,
      one.content,
      one.product,
      one.steps,
    ]),
  };
}

const empty = { goal: "", content: "", product: "", steps: "" };

/** Khung 5512 trống để tự gõ. */
const blank = (values: LessonValues): LessonPlan => ({
  ...toPlan(values, {
    title: values.ten,
    goals: { knowledge: "", ability: "", quality: "" },
    equipment: "",
    activities: [empty, empty, empty, empty],
  }),
  manual: true,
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
    "Bấm vào chữ để sửa. Lưu vào Bài của tôi để mở lại sau.",
  ],
  editLabel: "Sửa thông tin bài",
  wordNote: "Tải và sửa không mất lượt.",
  documentClass: "giaoan",
  guest: {
    title: "Đăng nhập để soạn bài bằng AI",
    text: "Mỗi thầy cô có 5 lượt miễn phí mỗi tuần. Cần tài khoản để trang đếm đúng lượt của từng người.",
  },
  generate: async (values, signal) =>
    toPlan(values, (await callAi("lesson", values, signal)) as LessonOutput),
  wordPath: "/api/lesson-plan/docx",
  sample,
  save: "lesson",
  blank: { fields: ["mon", "lop"], make: blank },
};
