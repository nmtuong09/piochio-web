import { describe, expect, it } from "vitest";
import data from "./pairs.json";
import { done, flip, missed, newPlay, PAIRS, pass } from "./rules.ts";

const pairs = data.pairs as [string, string][];
const find = (cards: readonly { pair: number }[], pair: number) =>
  cards.flatMap((card, i) => (card.pair === pair ? [i] : []));

describe("Lật cặp đối đầu", () => {
  it("không có hai thẻ trùng chữ trong cả bộ", () => {
    expect(new Set(pairs.flat()).size).toBe(pairs.length * 2);
  });

  it("đúng cặp thì được điểm và lật tiếp, sai thì đổi lượt", () => {
    let play = newPlay(pairs, () => 0.3);
    expect(play.cards).toHaveLength(PAIRS * 2);
    const [one, two] = [...new Set(play.cards.map((c) => c.pair))] as [number, number];
    play = flip(flip(play, find(play.cards, one)[0] as number), find(play.cards, two)[0] as number);
    expect(missed(play)).toBe(true);
    play = pass(play);
    expect(play).toMatchObject({ turn: 1, open: [] });
    for (const i of find(play.cards, one)) play = flip(play, i);
    expect(play).toMatchObject({ turn: 1, scores: [0, 1] });
  });

  it("tìm đủ cặp thì xong", () => {
    let play = newPlay(pairs, () => 0.7);
    for (const pair of new Set(play.cards.map((c) => c.pair))) {
      for (const i of find(play.cards, pair)) play = flip(play, i);
    }
    expect(done(play)).toBe(true);
  });
});
