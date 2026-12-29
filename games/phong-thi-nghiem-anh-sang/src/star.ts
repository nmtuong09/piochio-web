// Ánh sáng 1: chiếu đèn vào gương phẳng sao cho trúng ngôi sao.
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color } from "three";
import { GROUND, INK, MIRROR, RAY, SKY } from "./art/colors.ts";
import { ray } from "./ray.ts";
import { aim, vector } from "./rules.ts";

const { box, label, place, podium, star } = shapes;
const HIT: [number, number] = [0, 0.55];
const LENGTH = 3.4;

export const starLab: Experiment = {
  slug: "trung-sao",
  name: "Bắn tia trúng sao",
  question: "Chiếu đèn vào gương phẳng. Tia phản xạ đi đâu so với ngôi sao?",
  choices: ["Trúng sao", "Đi cao hơn sao", "Đi thấp hơn sao"],
  controls: [
    { key: "i", label: "Góc tới", unit: "độ", min: 10, max: 75, step: 5, value: 30 },
    { key: "s", label: "Sao lệch pháp tuyến", unit: "độ", min: 20, max: 70, step: 5, value: 50 },
  ],
  assumptions: "Gương phẳng, tia sáng hẹp. Góc đo từ pháp tuyến.",
  solve({ i = 30, s = 50 }) {
    return {
      answer: aim(i, s),
      seconds: 2,
      explain: "Góc phản xạ bằng góc tới, nên muốn trúng sao thì góc tới phải bằng góc của sao.",
      readings: [
        ["Góc tới", `${num(i)}°`],
        ["Góc phản xạ", `${num(i)}°`],
        ["Góc giữa tia tới và tia phản xạ", `${num(2 * i)}°`],
        ["Góc của sao", `${num(s)}°`],
      ],
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY);
    ctx.setView({ position: [0, 2.6, 11.5], target: [0, 2.1, 0], fov: 34, minAspect: 1.35 });
    const tag = (text: string) =>
      label(text, { color: INK, background: shapes.COLORS.white, height: 0.38 });
    const normal = Array.from({ length: 9 }, (_, k) =>
      place(box(0.05, 0.22, 0.05, RAY.normal), [0, HIT[1] + 0.25 + k * 0.4, 0]),
    );
    const goal = star();
    const incoming = ray(RAY.in);
    const outgoing = ray(RAY.out);
    root.add(
      place(podium(5.8, GROUND), [0, -0.05, -0.3]),
      place(box(5, 0.18, 0.8, MIRROR, 0.04), [0, HIT[1] - 0.09, 0]),
      ...normal,
      place(tag("Pháp tuyến"), [0, HIT[1] + 3.9, 0]),
      goal,
      incoming.object,
      outgoing.object,
    );

    let i = 30;
    let time = -1;
    const set = (values: Record<string, number>) => {
      i = values.i as number;
      const [x, y] = vector(values.s as number, LENGTH);
      goal.position.set(HIT[0] + x, HIT[1] + y, 0.2);
    };
    const pose = (u: number) => {
      incoming.into(HIT, i, LENGTH, Math.min(1, u * 2 || 1), "i");
      outgoing.from(HIT, i, LENGTH, Math.max(0, u * 2 - 1), "i′");
    };

    return {
      preview(values) {
        set(values);
        time = -1;
        incoming.into(HIT, i, LENGTH, 1);
        outgoing.from(HIT, i, LENGTH, 0);
      },
      start(values) {
        set(values);
        time = 0;
        pose(0.01);
      },
      finish(values) {
        set(values);
        time = -1;
        pose(1);
      },
      update(dt) {
        goal.rotation.y += dt;
        if (time < 0) return;
        time += dt;
        pose(Math.min(1, Math.max(0.01, time / 1.8)));
      },
    };
  },
};
