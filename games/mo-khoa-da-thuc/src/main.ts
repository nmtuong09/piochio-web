import { MASCOT, POSTER } from "virtual:data";
import { el, type GameContext, type GameModule, runGame } from "@piochio/game-kit";
import data from "./locks.json";
import { cardOrder, type Lock, newPlay, nextLock, opened, type Play, pickStep } from "./rules.ts";
import { buildVaultScene } from "./scene.ts";

const locks = data.locks as Lock[];

interface State {
  ctx: GameContext;
  scene: Awaited<ReturnType<typeof buildVaultScene>>;
  play: Play;
}

function show({ ctx, play, scene }: State, focus = false) {
  const [expression, steps, hint] = locks[play.lock] as Lock;
  const open = opened(play, locks);
  scene.steps(play.step);
  const cards = cardOrder(play.lock)
    .filter((step) => step >= play.step)
    .map((step) =>
      el("button", {
        type: "button",
        textContent: steps[step] as string,
        onclick: () => ctx.dispatch({ type: "pick", index: step }),
      }),
    );
  const next = el("button", {
    type: "button",
    className: "nut",
    textContent: play.lock + 1 === locks.length ? "Xem kết quả" : "Khóa tiếp",
    onclick: () => ctx.dispatch({ type: "next" }),
  });
  const feedback = el("p", {
    className: "phanhoi",
    textContent: open
      ? "Mở được rồi!"
      : play.wrong
        ? `Chưa phải bước tiếp theo. ${hint}`
        : "Chọn bước biến đổi tiếp theo.",
  });
  feedback.setAttribute("aria-live", "polite");
  const chain = [expression, ...steps.slice(0, play.step)].join(" = ");
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Khóa ${play.lock + 1} trên ${locks.length}` }),
      el("span", { textContent: `Chọn sai: ${play.mistakes}` }),
    ),
    el("p", { className: "cauhoi", textContent: chain }),
    el("div", { className: "the" }, ...cards),
    el("div", { className: "traloi" }, feedback, ...(open ? [next] : [])),
  );
  if (open) next.focus();
  else if (focus) cards[0]?.focus();
}

function showDone({ ctx, play, scene }: State) {
  scene.finish();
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
      el("h2", { textContent: `Đã mở ${locks.length} khóa` }),
      el("p", { textContent: `Số lần phải chọn lại: ${play.mistakes}.` }),
      again,
    ),
  );
  again.focus();
}

const game: GameModule<State> = {
  async init(ctx) {
    const state = { ctx, scene: await buildVaultScene(ctx), play: newPlay() };
    show(state);
    return state;
  },
  update(state, dt) {
    state.scene.update(dt);
  },
  onAction(state, action) {
    const { ctx, play } = state;
    if (action.type === "pick") {
      state.play = pickStep(play, locks, action.index);
      if (state.play === play) return;
      ctx.sound.play(state.play.wrong ? "wrong" : "right");
      show(state, true);
    } else if (action.type === "next") {
      state.play = nextLock(play, locks);
      if (state.play === play) return;
      if (state.play.done) return showDone(state);
      show(state, true);
    } else {
      state.play = newPlay();
      state.scene.reset();
      ctx.celebrate(false);
      show(state, true);
    }
  },
  dispose() {},
};

void runGame(game, { poster: POSTER });
