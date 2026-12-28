import { MASCOT, POSTER } from "virtual:data";
import {
  answerQuiz,
  focusFirstChoice,
  type GameContext,
  type GameModule,
  newQuiz,
  nextQuiz,
  type Question,
  type Quiz,
  runGame,
  showAnswer,
  showQuestion,
  showResult,
} from "@piochio/game-kit";
import data from "./questions.json";
import { legs } from "./rules.ts";
import { type BoatScene, buildBoatScene } from "./scene.ts";

const questions = data as Question[];

interface State {
  ctx: GameContext;
  boats: BoatScene;
  quiz: Quiz;
  time: number;
}

const game: GameModule<State> = {
  async init(ctx) {
    const boats = await buildBoatScene(ctx);
    const quiz = newQuiz();
    showQuestion(ctx, questions, quiz);
    return { ctx, boats, quiz, time: 0 };
  },
  update(state, dt, t) {
    state.boats.update(dt, t);
  },
  onAction(state, action) {
    const { ctx, quiz } = state;
    if (action.type === "pick") {
      state.quiz = answerQuiz(quiz, questions, action.index);
      if (state.quiz === quiz) return;
      // Thuyền cập nhật ngay khi trả lời.
      state.boats.setLegs(legs(state.quiz));
      showAnswer(ctx, questions, state.quiz);
      if (state.quiz.score > quiz.score) state.boats.cheer();
    } else if (action.type === "next") {
      state.quiz = nextQuiz(quiz, questions);
      if (state.quiz.done) {
        state.boats.finish(state.quiz.score === questions.length);
        return showResult(ctx, questions.length, state.quiz.score, MASCOT);
      }
      ctx.celebrate(false);
      showQuestion(ctx, questions, state.quiz);
      focusFirstChoice(ctx);
    } else {
      state.quiz = newQuiz();
      state.boats.setLegs(legs(state.quiz));
      state.boats.reset();
      ctx.celebrate(false);
      showQuestion(ctx, questions, state.quiz);
      focusFirstChoice(ctx);
    }
  },
  dispose() {},
};

void runGame(game, { poster: POSTER });
