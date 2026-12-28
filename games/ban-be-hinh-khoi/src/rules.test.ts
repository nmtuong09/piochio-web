import { describe, expect, it } from "vitest";
import data from "./questions.json";
import { newPlay, nextRound, pickShape } from "./rules.ts";

const { shapes, rounds } = data;
const other = (shape: number) => (shape + 1) % shapes.length;

describe("bạn bè hình khối", () => {
  it("mỗi lượt có đúng một khối đúng, khối nào cũng được hỏi", () => {
    expect(new Set(shapes.map((shape) => shape.name)).size).toBe(shapes.length);
    for (const round of rounds) expect(shapes[round]).toBeDefined();
    expect(new Set(rounds).size).toBe(shapes.length);
  });

  it("chạm sai thì thử lại được, không mất lượt", () => {
    let play = pickShape(newPlay(), rounds, other(rounds[0] as number));
    expect(play).toMatchObject({ round: 0, result: "wrong" });
    expect(nextRound(play, rounds)).toBe(play);
    play = pickShape(play, rounds, rounds[0] as number);
    expect(play.result).toBe("right");
    expect(pickShape(play, rounds, other(rounds[0] as number))).toBe(play);
  });

  it("chạm đúng hết các lượt thì xong", () => {
    let play = newPlay();
    for (const shape of rounds) play = nextRound(pickShape(play, rounds, shape), rounds);
    expect(play.done).toBe(true);
    expect(nextRound(play, rounds)).toBe(play);
  });
});
