import { expect, test } from "vitest";
import { examPoints } from "./documents.ts";

const sum = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) * 100) / 100;

test("FR-DE-02: đề 7 câu trắc nghiệm và 3 câu tự luận cộng đúng 10 điểm", () => {
  const points = examPoints(7, 3);
  expect(points.choices).toEqual([0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 0.9]);
  expect(points.essays).toEqual([1.33, 1.33, 1.34]);
  expect(sum([...points.choices, ...points.essays])).toBe(10);
});

test("mọi số câu cho phép đều cộng đúng 10", () => {
  for (let tn = 0; tn <= 40; tn += 1) {
    for (let tl = 0; tl <= 10; tl += 1) {
      if (tn + tl === 0) continue;
      const points = examPoints(tn, tl);
      expect(sum([...points.choices, ...points.essays]), `${tn}+${tl}`).toBe(10);
    }
  }
});
