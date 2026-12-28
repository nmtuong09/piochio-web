import { MASCOT, POSTER } from "virtual:data";
import { type Question, quizGame, runGame } from "@piochio/game-kit";
import data from "./questions.json";
import { buildCakeScene } from "./scene.ts";

const game = quizGame(data.questions as Question[], MASCOT, async (ctx) => {
  const cake = await buildCakeScene(ctx, data.cakes);
  return {
    ask: (quiz) => cake.show(quiz.index),
    answer(_quiz, right) {
      if (right) cake.cheer();
    },
    finish: () => cake.finish(),
    reset: () => cake.reset(),
    update: (dt) => cake.update(dt),
  };
});

void runGame(game, { poster: POSTER });
