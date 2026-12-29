// Ánh sáng 2: mặt nhẵn và mặt nhám.
import { type Experiment, num, shapes } from "@piochio/game-kit";
import { Color } from "three";
import { GROUND, MIRROR, RAY, SKY } from "./art/colors.ts";
import { ray } from "./ray.ts";
import { outAngle, tilts } from "./rules.ts";

const { box, place, podium } = shapes;
const POINTS = [-1.7, 0, 1.7];
const Y = 0.75;

export const roughLab: Experiment = {
  slug: "guong-nham",
  name: "Mặt nhẵn và mặt nhám",
  question: "Chiếu ba tia song song. Ba tia phản xạ có còn song song không?",
  choices: ["Còn song song", "Không còn song song"],
  controls: [
    { key: "r", label: "Độ gồ ghề", unit: "độ", min: 0, max: 15, step: 5, value: 10 },
    { key: "i", label: "Góc tới", unit: "độ", min: 20, max: 60, step: 5, value: 35 },
  ],
  assumptions:
    "Mỗi chỗ trên mặt coi như một gương phẳng nhỏ; độ gồ ghề là góc nghiêng của gương nhỏ.",
  solve({ r = 10, i = 35 }) {
    const angles = tilts(r).map((tilt) => outAngle(i, tilt));
    return {
      answer: r === 0 ? 0 : 1,
      seconds: 2,
      explain:
        r === 0
          ? "Mặt nhẵn: ba tia phản xạ cùng một hướng nên nhìn thấy ảnh."
          : "Mặt nhám: định luật vẫn đúng ở từng chỗ, nhưng mỗi chỗ nghiêng một kiểu.",
      readings: angles.map((angle, k) => [`Tia ${k + 1} lệch đường thẳng đứng`, `${num(angle)}°`]),
    };
  },
  async build(ctx, root) {
    ctx.scene.background = new Color(SKY);
    ctx.setView({ position: [0, 2.6, 11.5], target: [0, 1.9, 0], fov: 34, minAspect: 1.35 });
    const facets = POINTS.map((x) => place(box(1.55, 0.18, 0.8, MIRROR, 0.04), [x, Y - 0.09, 0]));
    const incoming = POINTS.map(() => ray(RAY.in));
    const outgoing = POINTS.map(() => ray(RAY.out));
    root.add(
      place(podium(5.8, GROUND), [0, -0.05, -0.3]),
      ...facets,
      ...incoming.map((one) => one.object),
      ...outgoing.map((one) => one.object),
    );

    let r = 10;
    let i = 35;
    let time = -1;
    const set = (values: Record<string, number>) => {
      r = values.r as number;
      i = values.i as number;
      tilts(r).forEach((tilt, k) => {
        const facet = facets[k];
        // Pháp tuyến nghiêng sang phải là mặt xoay theo chiều kim đồng hồ.
        if (facet) facet.rotation.z = (-tilt * Math.PI) / 180;
      });
    };
    const pose = (down: number, up: number) => {
      tilts(r).forEach((tilt, k) => {
        const at: [number, number] = [POINTS[k] as number, Y];
        incoming[k]?.into(at, i, 2.8, down);
        outgoing[k]?.from(at, outAngle(i, tilt), 2.8, up);
      });
    };

    return {
      preview(values) {
        set(values);
        time = -1;
        pose(1, 0);
      },
      start(values) {
        set(values);
        time = 0;
        pose(0.01, 0);
      },
      finish(values) {
        set(values);
        time = -1;
        pose(1, 1);
      },
      update(dt) {
        if (time < 0) return;
        time += dt;
        const u = Math.min(1, time / 1.8);
        pose(Math.min(1, Math.max(0.01, u * 2)), Math.max(0, u * 2 - 1));
      },
    };
  },
};
