// Luật đua thuyền, hàm thuần: đúng thì tiến một chặng, sai thì đứng yên.
import { answeredCount, type Quiz } from "@piochio/game-kit/quiz";

/** Thuyền bạn (đối thủ) đi đều mỗi câu một chặng ngắn hơn, nên đúng hết thì về trước. */
export const legs = (quiz: Quiz) => ({ own: quiz.score, rival: answeredCount(quiz) });
