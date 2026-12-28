// Game hỏi đáp dùng chung: luật ở quiz.ts, mỗi game chỉ lo phần cảnh.
import { answerQuiz, newQuiz, nextQuiz, type Question, type Quiz } from "./quiz.ts";
import { focusFirstChoice, showAnswer, showQuestion, showResult } from "./quiz-panel.ts";
import type { GameContext, GameModule } from "./runtime.ts";

export interface QuizScene {
  /** Một câu mới được đặt ra, kể cả câu đầu. */
  ask?(quiz: Quiz): void;
  answer(quiz: Quiz, right: boolean): void;
  finish(perfect: boolean): void;
  reset?(): void;
  update(dt: number, t: number): void;
}

interface State {
  ctx: GameContext;
  scene: QuizScene;
  quiz: Quiz;
}

export function quizGame(
  questions: readonly Question[],
  mascot: string,
  build: (ctx: GameContext) => Promise<QuizScene>,
): GameModule<State> {
  const ask = ({ ctx, scene, quiz }: State) => {
    showQuestion(ctx, questions, quiz);
    scene.ask?.(quiz);
  };
  return {
    async init(ctx) {
      const state = { ctx, scene: await build(ctx), quiz: newQuiz() };
      ask(state);
      return state;
    },
    update(state, dt, t) {
      state.scene.update(dt, t);
    },
    onAction(state, action) {
      const { ctx, quiz } = state;
      if (action.type === "pick") {
        state.quiz = answerQuiz(quiz, questions, action.index);
        if (state.quiz === quiz) return;
        showAnswer(ctx, questions, state.quiz);
        state.scene.answer(state.quiz, state.quiz.score > quiz.score);
      } else if (action.type === "next") {
        state.quiz = nextQuiz(quiz, questions);
        if (state.quiz === quiz) return;
        if (state.quiz.done) {
          state.scene.finish(state.quiz.score === questions.length);
          return showResult(ctx, questions.length, state.quiz.score, mascot);
        }
        ctx.celebrate(false);
        ask(state);
        focusFirstChoice(ctx);
      } else {
        state.quiz = newQuiz();
        state.scene.reset?.();
        ctx.celebrate(false);
        ask(state);
        focusFirstChoice(ctx);
      }
    },
    dispose() {},
  };
}
