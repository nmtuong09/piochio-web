import tools from "./tools.json";

export const quizzes = tools.quizzes as unknown as Record<
  "thuyen" | "ps" | "van" | "anh" | "su",
  [string, string[], number, string][]
>;
