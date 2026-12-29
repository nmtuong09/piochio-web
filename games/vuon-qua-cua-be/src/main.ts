import { MASCOT, POSTER, VOICES } from "virtual:data";
import { el, type GameContext, type GameModule, runGame } from "@piochio/game-kit";
import {
  APPLES,
  check,
  NUMBERS,
  newPlay,
  next,
  type Play,
  ROUNDS,
  toggle,
  wanted,
} from "./rules.ts";
import { buildOrchardScene } from "./scene.ts";
import { createVoice, type Voice } from "./voice.ts";

interface State {
  ctx: GameContext;
  scene: Awaited<ReturnType<typeof buildOrchardScene>>;
  voice: Voice;
  play: Play;
}

const ask = ({ play }: State) => `Bé hái ${NUMBERS[wanted(play)]} quả táo`;

function say(state: State, text = ask(state)) {
  const n = wanted(state.play);
  if (!state.ctx.sound.muted) state.voice.say(String(n), text);
}

function message({ play }: State) {
  if (play.answered === "right") return `Đúng rồi, ${NUMBERS[wanted(play)]} quả!`;
  if (play.answered === "more") return "Còn thiếu, bé hái thêm nhé.";
  if (play.answered === "less") return "Hơi nhiều, bé cho bớt về cây nhé.";
  return "Chạm quả táo để hái, hái xong bấm Xong rồi.";
}

function show(state: State, focus?: number) {
  const { ctx, play, scene } = state;
  const right = play.answered === "right";
  scene.basket(play.basket);
  const apples = Array.from({ length: APPLES }, (_, i) => {
    const button = el("button", {
      type: "button",
      textContent: play.basket.includes(i) ? "🧺" : "🍎",
      onclick: () => ctx.dispatch({ type: "pick", index: i }),
    });
    button.setAttribute("aria-label", `Quả táo ${i + 1}`);
    button.setAttribute("aria-pressed", String(play.basket.includes(i)));
    button.disabled = right;
    return button;
  });
  const action = el("button", {
    type: "button",
    className: "nut",
    textContent: !right
      ? "Xong rồi"
      : play.round + 1 === ROUNDS.length
        ? "Xem hoa thưởng"
        : "Lượt tiếp",
    onclick: () => ctx.dispatch({ type: "next" }),
  });
  const feedback = el("p", { className: "phanhoi", textContent: message(state) });
  feedback.setAttribute("aria-live", "polite");
  const speaker = el("button", {
    type: "button",
    className: "nghe",
    textContent: "🔊",
    onclick: () => say(state),
  });
  speaker.setAttribute("aria-label", "Nghe lại");
  speaker.hidden = !state.voice.ready();
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Lượt ${play.round + 1} trên ${ROUNDS.length}` }),
      el("span", { textContent: `Trong giỏ ${play.basket.length}` }),
    ),
    el(
      "p",
      { className: "cauhoi" },
      el("span", { className: "so", textContent: String(wanted(play)) }),
      ask(state),
      speaker,
    ),
    el("div", { className: "qua" }, ...apples),
    el("div", { className: "traloi" }, feedback, action),
  );
  if (right) action.focus();
  else if (focus !== undefined) apples[focus]?.focus();
}

function showDone(state: State) {
  const { ctx, scene } = state;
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
      el("h2", { textContent: "Bé đếm được đến mười rồi!" }),
      again,
    ),
  );
  again.focus();
}

const game: GameModule<State> = {
  async init(ctx) {
    const scene = await buildOrchardScene(ctx);
    let state: State | undefined;
    const voice = createVoice(VOICES, () => state && !state.play.done && show(state));
    state = { ctx, scene, voice, play: newPlay() };
    show(state);
    return state;
  },
  update(state, dt) {
    state.scene.update(dt);
  },
  onAction(state, action) {
    const { ctx, play } = state;
    if (action.type === "pick") {
      state.play = toggle(play, action.index);
      if (state.play === play) return;
      ctx.sound.play("tap");
      show(state, action.index);
    } else if (action.type === "next" && play.answered !== "right") {
      state.play = check(play);
      const right = state.play.answered === "right";
      ctx.sound.play(right ? "right" : "wrong");
      if (right) state.scene.cheer();
      show(state);
      if (!right) ctx.panel.querySelector<HTMLButtonElement>(".nut")?.focus();
    } else if (action.type === "next") {
      state.play = next(play);
      if (state.play.done) return showDone(state);
      show(state, 0);
      say(state);
    } else {
      state.play = newPlay();
      state.scene.reset();
      ctx.celebrate(false);
      show(state, 0);
    }
  },
  dispose(state) {
    state.voice.stop();
  },
};

void runGame(game, { poster: POSTER });
