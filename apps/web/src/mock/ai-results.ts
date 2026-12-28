/** Kết quả AI giả: đề Toán 8 và giáo án mẫu của bản giao diện mẫu. */
import tools from "./tools.json";

export type LessonSample = {
  title: string;
  goals: [string, string][];
  equipment: string;
  activities: string[][];
};

export type ExamChoice = { question: string; options: string[]; answer: number; level: string };
export type ExamEssay = { question: string; solution: string; level: string };

export const lessonSample: LessonSample = {
  title: tools.lesson.ten,
  goals: tools.lesson.mt as [string, string][],
  equipment: tools.lesson.tb,
  activities: tools.lesson.hd,
};

export const examChoices: ExamChoice[] = tools.exam.tn.map((row) => ({
  question: row[0] as string,
  options: row[1] as string[],
  answer: row[2] as number,
  level: row[3] as string,
}));

export const examEssays: ExamEssay[] = tools.exam.tl.map(([question, solution, level]) => ({
  question: question as string,
  solution: solution as string,
  level: level as string,
}));

export const storyboard = tools.storyboard as [string, string, string][];
export const videoStyles = tools.videoStyles as [string, string, string][];

/** AI giả trả lời sau vài giây. */
export const FAKE_AI_MS = 3000;
export const fakeAi = <T>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), FAKE_AI_MS));

export const WEEKLY_CREDITS = 5;
export const MOCK_USER_ID = "mau";
/** Lúc có lượt mới và lúc trang hết chạm trần (dữ liệu giả). */
export const WEEK_RESET_AT = "2027-01-04T00:00:00+07:00";
export const DAY_RESET_AT = "2026-12-29T00:00:00+07:00";
