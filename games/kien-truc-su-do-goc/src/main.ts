import { MASCOT, POSTER } from "virtual:data";
import { el, type GameContext, type GameModule, runGame } from "@piochio/game-kit";
import data from "./levels.json";
import { advice, clamp, fits, kindOf, type Level } from "./rules.ts";
import { buildSiteScene } from "./scene.ts";

const levels = data.levels as Level[];
const START = 10;

interface State {
  ctx: GameContext;
  scene: Awaited<ReturnType<typeof buildSiteScene>>;
  level: number;
  angle: number;
  built: boolean;
  tries: number;
  message: string;
}

function show(state: State) {
  const { ctx } = state;
  const level = levels[state.level] as Level;
  const reading = el("output", { className: "so-do" });
  const slider = el("input", { type: "range", min: "0", max: "180", step: "1" });
  slider.setAttribute("aria-label", "Số đo góc");
  const set = (angle: number) => {
    state.angle = clamp(angle);
    state.scene.angle(state.angle);
    slider.value = String(state.angle);
    reading.textContent = `${state.angle}° · ${kindOf(state.angle)}`;
  };
  slider.oninput = () => set(Number(slider.value));
  const nudge = (step: number) =>
    el("button", {
      type: "button",
      textContent: step > 0 ? `+${step}°` : `−${-step}°`,
      onclick: () => set(state.angle + step),
    });
  const action = el("button", {
    type: "button",
    className: "nut",
    textContent: !state.built
      ? "Dựng"
      : state.level + 1 === levels.length
        ? "Xem kết quả"
        : "Màn tiếp",
    onclick: () =>
      ctx.dispatch(state.built ? { type: "next" } : { type: "pick", index: state.angle }),
  });
  const feedback = el("p", { className: "phanhoi", textContent: state.message });
  feedback.setAttribute("aria-live", "polite");
  const controls = el("div", { className: "do" }, nudge(-10), nudge(-1), nudge(1), nudge(10));
  if (state.built) {
    slider.disabled = true;
    for (const button of controls.querySelectorAll("button")) button.disabled = true;
  }
  set(state.angle);
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Màn ${state.level + 1} trên ${levels.length}` }),
      el("span", { textContent: level.item }),
    ),
    el("p", { className: "cauhoi", textContent: level.name }),
    reading,
    slider,
    controls,
    el("div", { className: "traloi" }, feedback, action),
  );
  if (state.built) action.focus();
}

function showDone(state: State) {
  const { ctx } = state;
  state.scene.finish();
  ctx.celebrate(true);
  ctx.sound.play("done");
  const again = el("button", {
    type: "button",
    className: "nut",
    textContent: "Chơi lại",
    onclick: () => ctx.dispatch({ type: "restart" }),
  });
  ctx.panel.replaceChildren(
    el(
      "div",
      { className: "xong" },
      el("template", { innerHTML: MASCOT }).content,
      el("h2", { textContent: `Đã dựng đủ ${levels.length} công trình` }),
      el("p", { textContent: `Số lần phải chỉnh lại: ${state.tries}.` }),
      again,
    ),
  );
  again.focus();
}

const fresh = {
  level: 0,
  angle: START,
  built: false,
  tries: 0,
  message: "Chỉnh góc rồi bấm Dựng.",
};

const game: GameModule<State> = {
  async init(ctx) {
    const state: State = { ctx, scene: await buildSiteScene(ctx), ...fresh };
    show(state);
    return state;
  },
  update(state, dt) {
    state.scene.update(dt);
  },
  onAction(state, action) {
    const { ctx } = state;
    const level = levels[state.level] as Level;
    if (action.type === "pick") {
      if (state.built) return;
      state.built = fits(level, action.index);
      if (state.built) {
        state.message = `Đạt! ${action.index}° là ${kindOf(action.index)}.`;
        state.scene.built();
      } else {
        state.tries += 1;
        state.message = advice(level, action.index);
      }
      ctx.sound.play(state.built ? "right" : "wrong");
      show(state);
    } else if (action.type === "next") {
      if (!state.built) return;
      if (state.level + 1 === levels.length) return showDone(state);
      Object.assign(state, {
        level: state.level + 1,
        angle: START,
        built: false,
        message: fresh.message,
      });
      show(state);
    } else {
      Object.assign(state, fresh);
      state.scene.reset();
      ctx.celebrate(false);
      show(state);
    }
  },
  dispose() {},
};

void runGame(game, { poster: POSTER });
