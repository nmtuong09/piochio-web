import { MASCOT, POSTER } from "virtual:data";
import { type Question, quizGame, runGame } from "@piochio/game-kit";
import data from "./questions.json";
import { buildFruitScene } from "./scene.ts";

const game = quizGame(data.questions as Question[], MASCOT, async (ctx) => {
  const stall = await buildFruitScene(ctx, data.fruits);
  return {
    ask: (quiz) => stall.show(quiz.index),
    answer(_quiz, right) {
      if (right) stall.cheer();
    },
    finish: stall.finish,
    reset: stall.reset,
    update: stall.update,
  };
});

void runGame(game, { poster: POSTER });
