import { questionProblems } from "@piochio/game-kit";
import { describe, expect, it } from "vitest";
import { answer, newPlay, next } from "./rules.ts";
import data from "./sets.json";

describe("Kéo co tri thức", () => {
  it("mỗi bộ câu hỏi đều đúng khuôn", () => {
    for (const questions of Object.values(data.sets)) {
      expect(questionProblems(questions as never)).toEqual([]);
    }
  });

  it("sai thì đội đó chờ, đúng thì kéo dây về mình", () => {
    let play = answer(newPlay(12), 0, false);
    expect(answer(play, 0, true)).toBe(play);
    play = answer(play, 1, true);
    expect(play).toMatchObject({ rope: 1, scores: [0, 1], taken: 1 });
    expect(answer(play, 0, true)).toBe(play);
    expect(next(play)).toMatchObject({ question: 1, locked: [false, false], taken: null });
  });

  it("cả hai sai thì dây đứng yên; kéo đủ bốn nấc thì thắng", () => {
    const stuck = answer(answer(newPlay(12), 0, false), 1, false);
    expect(stuck).toMatchObject({ taken: "none", rope: 0 });
    let play = newPlay(12);
    for (let i = 0; i < 4; i++) play = next(answer(play, 0, true));
    expect(play).toMatchObject({ done: true, rope: -4 });
  });
});
