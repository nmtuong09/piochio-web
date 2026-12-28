import { POSTER } from "virtual:data";
import { el, type GameContext, type GameModule, runGame } from "@piochio/game-kit";
import { newWheel, pool, SEGMENTS, SIZE, segments, setSize, spin, type Wheel } from "./rules.ts";
import { buildWheelScene, SPIN_SECONDS, type WheelScene } from "./scene.ts";

interface State {
  ctx: GameContext;
  scene: WheelScene;
  wheel: Wheel;
  /** Đang quay thì giữ hẹn giờ công bố. */
  timer: number;
}

const find = <T extends HTMLElement>(ctx: GameContext, selector: string) =>
  ctx.panel.querySelector(selector) as T;

/** Cập nhật chữ theo trạng thái, không dựng lại bảng để khỏi mất con trỏ bàn phím. */
function show({ ctx, wheel, timer }: State) {
  const left = pool(wheel).length;
  find(ctx, ".sogoi").textContent = timer ? "…" : String(wheel.last ?? "?");
  const button = find<HTMLButtonElement>(ctx, ".quay");
  // aria-disabled thay vì disabled: nút vẫn giữ con trỏ trong lúc quay.
  button.setAttribute("aria-disabled", String(timer !== 0 || left === 0));
  button.textContent = left === 0 ? "Đã gọi hết" : "Quay";
  find(ctx, ".dagoi").textContent =
    wheel.noRepeat && wheel.called.length && !timer
      ? `Đã gọi (${wheel.called.length}/${wheel.size}): ${wheel.called.join(", ")}`
      : "";
  find<HTMLButtonElement>(ctx, ".lai").hidden = !wheel.noRepeat || wheel.called.length === 0;
}

function stop(state: State) {
  clearTimeout(state.timer);
  state.timer = 0;
}

function reveal(state: State) {
  stop(state);
  state.scene.done();
  state.ctx.celebrate(true);
  state.ctx.sound.play("done");
  show(state);
}

function start(state: State) {
  if (state.timer) return;
  const next = spin(state.wheel, Math.random);
  if (next === state.wheel || next.last === null) return;
  state.wheel = next;
  state.ctx.celebrate(false);
  state.ctx.sound.play("tap");
  const slot = Math.floor(Math.random() * SEGMENTS);
  state.scene.write(segments(next.size, next.last as number, slot, Math.random));
  state.scene.spin(slot);
  if (!state.ctx.animated) return reveal(state);
  state.timer = window.setTimeout(() => reveal(state), SPIN_SECONDS * 1000);
  show(state);
}

function change(state: State, wheel: Wheel) {
  stop(state);
  state.wheel = wheel;
  state.ctx.celebrate(false);
  state.scene.write(segments(wheel.size, 1, 0, Math.random));
  show(state);
}

function build(state: State) {
  const { ctx } = state;
  const size = el("input", {
    type: "number",
    min: String(SIZE.min),
    max: String(SIZE.max),
    value: String(state.wheel.size),
    inputMode: "numeric",
  });
  size.onchange = () => {
    const wheel = setSize(state.wheel, size.valueAsNumber);
    size.value = String(wheel.size);
    if (wheel !== state.wheel) change(state, wheel);
  };
  const noRepeat = el("input", { type: "checkbox", checked: state.wheel.noRepeat });
  noRepeat.onchange = () => {
    state.wheel = { ...state.wheel, noRepeat: noRepeat.checked };
    show(state);
  };
  const number = el("p", { className: "sogoi" });
  number.setAttribute("aria-live", "polite");
  ctx.panel.replaceChildren(
    el("p", { className: "cauhoi", textContent: "Mời bạn số" }),
    number,
    el("button", {
      type: "button",
      className: "nut quay",
      textContent: "Quay",
      onclick: () => ctx.dispatch({ type: "next" }),
    }),
    el(
      "div",
      { className: "caidat" },
      el("label", {}, "Sĩ số", size),
      el("label", {}, noRepeat, "Không gọi lại số đã gọi"),
    ),
    el("p", { className: "dagoi" }),
    el("button", {
      type: "button",
      className: "nut phu lai",
      textContent: "Gọi lại từ đầu",
      onclick: () => ctx.dispatch({ type: "restart" }),
    }),
  );
}

const game: GameModule<State> = {
  async init(ctx) {
    const scene = await buildWheelScene(ctx);
    const state: State = { ctx, scene, wheel: newWheel(), timer: 0 };
    build(state);
    change(state, state.wheel);
    return state;
  },
  update(state, dt) {
    state.scene.update(dt);
  },
  onAction(state, action) {
    if (action.type === "restart") {
      change(state, newWheel(state.wheel.size, state.wheel.noRepeat));
      find<HTMLButtonElement>(state.ctx, ".quay").focus();
    } else start(state);
  },
  dispose: stop,
};

void runGame(game, { poster: POSTER });
