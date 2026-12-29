// TN đa thức 2: (a + b)² = a² + 2ab + b².
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color } from "three";
import { GROUND, INK, PIECE, SKY } from "./art/colors.ts";
import { piece, UNIT } from "./piece.ts";
import { square } from "./rules.ts";

const { label, place, podium } = shapes;

export const squareLab: Experiment = {
  slug: "binh-phuong-tong",
  name: "Bình phương của tổng",
  question: "Diện tích hình vuông cạnh a + b so với a² + b² thì thế nào?",
  choices: ["Bằng a² + b²", "Lớn hơn", "Nhỏ hơn"],
  controls: [
    { key: "a", label: "Cạnh a", unit: "dm", min: 2, max: 4, step: 0.5, value: 3 },
    { key: "b", label: "Cạnh b", unit: "dm", min: 0, max: 2, step: 0.5, value: 1 },
  ],
  assumptions: "a, b là độ dài nên không âm.",
  solve({ a = 3, b = 1 }) {
    const { whole, a2, b2, ab } = square(a, b);
    return {
      answer: ab === 0 ? 0 : 1,
      seconds: 2,
      explain:
        ab === 0
          ? "b = 0 thì không còn hai mảnh chữ nhật, nên hai bên bằng nhau."
          : "Ngoài a² và b² còn hai mảnh chữ nhật, mỗi mảnh rộng ab.",
      readings: [
        ["(a + b)²", `${num(whole)} dm²`],
        ["a² + b²", `${num(a2 + b2)} dm²`],
        ["Hai mảnh 2ab", `${num(2 * ab)} dm²`],
        ["a² + 2ab + b²", `${num(a2 + 2 * ab + b2)} dm²`],
      ],
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY);
    ctx.setView({ position: [0, 2.6, 9], target: [0, 1.7, 0], fov: 34, minAspect: 1.35 });
    const pieces = [PIECE.big, PIECE.side, PIECE.side, PIECE.small].map(piece);
    const tags = ["a²", "ab", "ab", "b²"].map((text) =>
      label(text, { color: INK, background: shapes.COLORS.white, height: 0.4 }),
    );
    const board = shapes.group(...pieces.map((one) => one.object), ...tags);
    root.add(place(podium(5.8, GROUND), [0, -0.05, -0.3]), board);

    let values = { a: 3, b: 1 };
    let time = -1;
    /** u = 0 là một hình vuông liền, u = 1 là bốn mảnh tách ra. */
    const pose = (u: number) => {
      const { a, b } = values;
      const gap = 0.6 * u;
      const places: [number, number, number, number][] = [
        [0, b + gap, a, a],
        [a + gap, b + gap, b, a],
        [0, 0, a, b],
        [a + gap, 0, b, b],
      ];
      places.forEach(([x, y, width, height], i) => {
        pieces[i]?.put(x, y, width, height);
        const tag = tags[i];
        if (!tag) return;
        tag.visible = u === 1 && width > 0 && height > 0;
        tag.position.set((x + width / 2) * UNIT, (y + height / 2) * UNIT + 0.25, 0.35);
      });
      board.position.x = (-(a + b + gap) / 2) * UNIT;
    };
    const set = (next: Record<string, number>) => {
      values = { a: next.a as number, b: next.b as number };
    };

    return {
      preview(next) {
        set(next);
        time = -1;
        pose(0);
      },
      start(next) {
        set(next);
        time = 0;
        pose(0);
      },
      finish(next) {
        set(next);
        time = -1;
        pose(1);
      },
      update(dt) {
        if (time < 0) return;
        time += dt;
        pose(Math.min(1, time / 1.8));
      },
    };
  },
};
