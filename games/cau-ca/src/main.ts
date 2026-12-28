import { MASCOT, POSTER } from "virtual:data";
import { type Question, quizGame, runGame } from "@piochio/game-kit";
import data from "./questions.json";
import { buildFishScene } from "./scene.ts";

const questions = data.questions as Question[];

const game = quizGame(questions, MASCOT, async (ctx) => {
  const pond = await buildFishScene(ctx);
  return {
    ask(quiz) {
      pond.write(questions[quiz.index]?.[1] ?? []);
      pond.ask();
    },
    answer: pond.answer,
    finish: pond.finish,
    reset: pond.reset,
    update: pond.update,
  };
});

void runGame(game, { poster: POSTER });
