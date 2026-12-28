import "server-only";
import { aiUnitOfWork, mockAiProvider } from "@piochio/adapters";
import { TERMS_VERSION } from "@piochio/contracts";
import {
  type AiTool,
  demoAiTool,
  examAiTool,
  generateWithAi,
  getCredits,
  lessonAiTool,
} from "@piochio/core";
import { isProduction } from "@/env";
import { server } from "./context";

export function ai() {
  const { db, env, clock } = server();
  // Sổ đăng ký: công cụ tắt thì như không có. Ứng dụng thử không chạy ở bản production.
  const enabled = [
    env.LESSON_PLANNER && lessonAiTool,
    env.EXAM_BUILDER && examAiTool,
    !isProduction && demoAiTool,
  ].filter((tool) => tool !== false) as AiTool[];
  const uow = aiUnitOfWork(db);
  return {
    credits: getCredits({ uow, clock, weeklyCredits: env.AI_WEEKLY_CREDITS }),
    generate: generateWithAi({
      uow,
      clock,
      // Chỉ có AI giả lập, tới khi nhóm chọn hãng (PL15).
      provider: mockAiProvider(),
      tools: new Map(enabled.map((tool) => [tool.key, tool])),
      weeklyCredits: env.AI_WEEKLY_CREDITS,
      monthlyBudgetVnd: env.AI_MONTHLY_BUDGET_VND,
      termsVersion: TERMS_VERSION,
    }),
  };
}
