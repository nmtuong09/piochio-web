import { MASCOT, POSTER } from "virtual:data";
import { type Question, quizGame, runGame } from "@piochio/game-kit";
import data from "./questions.json";
import { legs } from "./rules.ts";
import { buildBoatScene } from "./scene.ts";

const questions = data as Question[];

const game = quizGame(questions, MASCOT, async (ctx) => {
  const boats = await buildBoatScene(ctx);
  return {
    // Thuyền cập nhật ngay khi trả lời.
    answer(quiz, right) {
      boats.setLegs(legs(quiz));
      if (right) boats.cheer();
    },
    finish: (perfect) => boats.finish(perfect),
    reset() {
      boats.setLegs({ own: 0, rival: 0 });
      boats.reset();
    },
    update: (dt, t) => boats.update(dt, t),
  };
});

void runGame(game, { poster: POSTER });
