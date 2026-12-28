/** Danh mục phân loại: mã dùng trong dữ liệu và địa chỉ, nhãn hiện cho người dùng. */

export const GRADES = {
  "mam-non": "Mầm non",
  "tieu-hoc": "Tiểu học",
  thcs: "THCS",
  thpt: "THPT",
} as const;

export const SUBJECTS = {
  toan: "Toán",
  van: "Ngữ văn",
  anh: "Tiếng Anh",
  khtn: "KHTN",
  sudia: "Lịch sử và Địa lí",
  tin: "Tin học",
  ly: "Vật lí",
  hoa: "Hóa học",
  sinh: "Sinh học",
  dia: "Địa lí",
  khac: "Khác",
} as const;

/** Lĩnh vực của mầm non. */
export const AREAS = {
  "the-chat": "Thể chất",
  "nhan-thuc": "Nhận thức",
  "ngon-ngu": "Ngôn ngữ",
  "tinh-cam": "Tình cảm và kỹ năng xã hội",
  "tham-my": "Thẩm mỹ",
} as const;

export const PURPOSES = {
  day: "Dạy trên lớp",
  on: "Ôn tập",
  soan: "Soạn bài",
  de: "Ra đề",
  phim: "Làm phim",
} as const;

export const POST_CATEGORIES = {
  "huong-dan": "Hướng dẫn sử dụng",
  "day-hoc-voi-ai": "Dạy học với AI",
  "tin-piochio": "Tin từ Piochio",
} as const;

export const PUBLISH_STATUSES = {
  draft: "Nháp",
  published: "Đã đăng",
  hidden: "Đã ẩn",
} as const;

export type Grade = keyof typeof GRADES;
export type Subject = keyof typeof SUBJECTS;
export type Area = keyof typeof AREAS;
export type Purpose = keyof typeof PURPOSES;
export type PostCategory = keyof typeof POST_CATEGORIES;
export type PublishStatus = keyof typeof PUBLISH_STATUSES;

/** Lớp CSS quy định màu của từng cấp; nhiều cấp thì lấy cấp đầu, không cấp nào thì màu chung. */
export type GradeTheme = "mn" | "th" | "cs" | "pt" | "lv";
const THEMES: Record<Grade, GradeTheme> = {
  "mam-non": "mn",
  "tieu-hoc": "th",
  thcs: "cs",
  thpt: "pt",
};
export function gradeTheme(grades: readonly Grade[]): GradeTheme {
  const first = grades[0];
  return first ? THEMES[first] : "lv";
}
