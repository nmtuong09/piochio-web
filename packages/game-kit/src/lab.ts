// Khung thí nghiệm (thiết kế asset 3D, mục 6): dự đoán, chạy, số đo, mũi tên lực, chạy chậm.
import { type BufferGeometry, Group, type Material, Mesh, Texture } from "three";
import { el } from "./dom.ts";
import type { GameContext, GameModule } from "./runtime.ts";

export interface Control {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
}
export type Values = Record<string, number>;

export interface Outcome {
  /** [tên số đo, giá trị đã ghi đơn vị] */
  readings: [string, string][];
  /** Số thứ tự dự đoán đúng. */
  answer: number;
  explain: string;
  /** Thời gian chạy thật của hiện tượng, giây. */
  seconds: number;
}

export interface LabScene {
  /** Bày cảnh theo số đang chọn, chưa chạy. */
  preview(values: Values): void;
  start(values: Values): void;
  /** Tư thế cuối, hiện đủ mũi tên lực. */
  finish(values: Values): void;
  update(dt: number): void;
}

export interface Experiment {
  slug: string;
  name: string;
  question: string;
  choices: string[];
  controls: Control[];
  /** Giả thiết của công thức, phải hiện trên màn hình. */
  assumptions: string;
  solve(values: Values): Outcome;
  /** Dựng cảnh vào `root`; đặt máy quay. */
  build(ctx: GameContext, root: Group): Promise<LabScene>;
}

export const SLOW = 4;

/** Số viết kiểu Việt Nam, tối đa `digits` chữ số thập phân. */
export const num = (value: number, digits = 2) =>
  value.toLocaleString("vi-VN", { maximumFractionDigits: digits });

export interface LabState {
  ctx: GameContext;
  labs: readonly Experiment[];
  lab: Experiment;
  scene: LabScene | null;
  root: Group;
  values: Values;
  guess: number | null;
  slow: boolean;
  timer: number;
  /** Đổi thí nghiệm nhanh hơn lúc nạp cảnh thì bỏ kết quả cũ. */
  turn: number;
  /** Đã được mở thẳng một thí nghiệm: không cho chuyển trong khung. */
  pinned: boolean;
}

function free(root: Group) {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    (object.geometry as BufferGeometry).dispose();
    for (const material of [object.material].flat() as Material[]) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
      material.dispose();
    }
  });
  root.clear();
}

const find = <T extends HTMLElement>(state: LabState, selector: string) =>
  state.ctx.panel.querySelector(selector) as T;

/** Xóa kết quả, mở lại nút dự đoán. */
function clearRun(state: LabState) {
  clearTimeout(state.timer);
  state.timer = 0;
  state.guess = null;
  state.ctx.celebrate(false);
  find(state, ".ketqua").replaceChildren();
  state.ctx.panel.querySelectorAll<HTMLButtonElement>(".dudoan button").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.disabled = false;
  });
  find(state, ".chay").setAttribute("aria-disabled", "true");
  state.scene?.preview(state.values);
}

function report(state: LabState) {
  clearTimeout(state.timer);
  state.timer = 0;
  const outcome = state.lab.solve(state.values);
  state.scene?.finish(state.values);
  const right = state.guess === outcome.answer;
  find(state, ".ketqua").replaceChildren(
    el(
      "p",
      { className: "phanhoi" },
      el("b", { textContent: right ? "Dự đoán đúng!" : "Chưa đúng như dự đoán" }),
      outcome.explain,
    ),
    el(
      "dl",
      {},
      ...outcome.readings.flatMap(([name, value]) => [
        el("dt", { textContent: name }),
        el("dd", { textContent: value }),
      ]),
    ),
  );
  state.ctx.sound.play(right ? "right" : "wrong");
  state.ctx.celebrate(right);
  find(state, ".chay").setAttribute("aria-disabled", "true");
}

function run(state: LabState) {
  if (state.timer || state.guess === null || !state.scene) return;
  if (find(state, ".chay").getAttribute("aria-disabled") === "true") return;
  state.ctx.panel.querySelectorAll<HTMLButtonElement>(".dudoan button").forEach((button) => {
    button.disabled = true;
  });
  find(state, ".chay").setAttribute("aria-disabled", "true");
  find(state, ".ketqua").replaceChildren(el("p", { textContent: "Đang chạy…" }));
  state.ctx.sound.play("tap");
  state.scene.start(state.values);
  if (!state.ctx.animated) return report(state);
  const seconds = state.lab.solve(state.values).seconds * (state.slow ? SLOW : 1);
  state.timer = window.setTimeout(() => report(state), seconds * 1000);
}

function draw(state: LabState) {
  const { ctx, lab, labs } = state;
  const tabs =
    state.pinned || labs.length < 2
      ? null
      : el(
          "nav",
          { className: "chon" },
          ...labs.map((other) => {
            const tab = el("button", {
              type: "button",
              textContent: other.name,
              onclick: () => {
                void show(state, other).then(() =>
                  ctx.panel
                    .querySelector<HTMLButtonElement>('.chon [aria-current="true"]')
                    ?.focus(),
                );
              },
            });
            tab.setAttribute("aria-current", String(other === lab));
            return tab;
          }),
        );
  const guesses = lab.choices.map((choice, i) =>
    el("button", {
      type: "button",
      textContent: choice,
      onclick: () => ctx.dispatch({ type: "pick", index: i }),
    }),
  );
  const controls = lab.controls.map((control) => {
    const shown = el("output", {
      textContent: `${num(state.values[control.key] as number)} ${control.unit}`,
    });
    const input = el("input", {
      type: "range",
      min: String(control.min),
      max: String(control.max),
      step: String(control.step),
      value: String(state.values[control.key]),
    });
    input.setAttribute("aria-label", `${control.label} (${control.unit})`);
    input.oninput = () => {
      state.values = { ...state.values, [control.key]: input.valueAsNumber };
      shown.textContent = `${num(input.valueAsNumber)} ${control.unit}`;
      clearRun(state);
    };
    return el("label", {}, el("span", { textContent: control.label }), input, shown);
  });
  const slow = el("input", { type: "checkbox", checked: state.slow });
  slow.onchange = () => {
    state.slow = slow.checked;
  };
  const results = el("div", { className: "ketqua" });
  results.setAttribute("aria-live", "polite");
  const parts = [
    tabs,
    el("p", { className: "cauhoi", textContent: lab.question }),
    el("p", { textContent: "Em đoán thế nào? Chọn rồi bấm cho chạy." }),
    el("div", { className: "dudoan" }, ...guesses),
    el("div", { className: "yeuto" }, ...controls),
    el(
      "div",
      { className: "hanhdong" },
      el("button", {
        type: "button",
        className: "nut chay",
        textContent: "Cho chạy",
        onclick: () => ctx.dispatch({ type: "next" }),
      }),
      el("label", {}, slow, `Chậm ${SLOW} lần`),
    ),
    results,
    el("p", { className: "giathiet", textContent: lab.assumptions }),
  ];
  ctx.panel.replaceChildren(...parts.filter((part) => part !== null));
}

async function show(state: LabState, lab: Experiment) {
  const turn = ++state.turn;
  clearTimeout(state.timer);
  state.timer = 0;
  state.lab = lab;
  state.scene = null;
  // Ảnh thay thế (máy không có WebGL) chụp thí nghiệm đầu; không dùng cho thí nghiệm khác.
  document.querySelector("#canh img")?.toggleAttribute("hidden", lab !== state.labs[0]);
  state.values = Object.fromEntries(lab.controls.map((control) => [control.key, control.value]));
  draw(state);
  const root = new Group();
  const scene = await lab.build(state.ctx, root);
  if (turn !== state.turn) return free(root);
  free(state.root);
  state.root.removeFromParent();
  state.root = root;
  state.ctx.scene.add(root);
  state.scene = scene;
  clearRun(state);
}

export function labGame(labs: readonly Experiment[]): GameModule<LabState> {
  return {
    async init(ctx) {
      ctx.panel.classList.add("lab");
      const state: LabState = {
        ctx,
        labs,
        lab: labs[0] as Experiment,
        scene: null,
        root: new Group(),
        values: {},
        guess: null,
        slow: false,
        timer: 0,
        turn: 0,
        pinned: false,
      };
      await show(state, state.lab);
      return state;
    },
    update(state, dt) {
      state.scene?.update(state.slow ? dt / SLOW : dt);
    },
    onAction(state, action) {
      if (action.type === "next") return run(state);
      if (action.type === "restart") return clearRun(state);
      if (state.timer) return;
      state.guess = action.index;
      state.ctx.panel.querySelectorAll(".dudoan button").forEach((button, i) => {
        button.setAttribute("aria-pressed", String(i === action.index));
      });
      find(state, ".chay").setAttribute("aria-disabled", "false");
    },
    open(state, slug) {
      const lab = state.labs.find((item) => item.slug === slug);
      if (!lab) return;
      state.pinned = true;
      void show(state, lab);
    },
    dispose(state) {
      clearTimeout(state.timer);
    },
  };
}
