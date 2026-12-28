import { MASCOT, POSTER, VOICES } from "virtual:data";
import { el, type GameContext, type GameModule, runGame } from "@piochio/game-kit";
import data from "./questions.json";
import { newPlay, nextRound, type Play, pickShape } from "./rules.ts";
import { buildShapeScene, type ShapeScene } from "./scene.ts";
import { createVoice, type Voice } from "./voice.ts";

const { shapes, rounds } = data;
const capital = (text: string) => text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);

interface State {
  ctx: GameContext;
  scene: ShapeScene;
  voice: Voice;
  play: Play;
  timer: number;
}

const target = (play: Play) => shapes[rounds[play.round] as number] as (typeof shapes)[number];

function sayTarget({ ctx, voice, play }: State) {
  if (!ctx.sound.muted) voice.say(target(play).audio, `Bé chạm vào ${target(play).name}`);
}

function showRound(state: State) {
  const { ctx, voice, play } = state;
  const name = el("b", { textContent: target(play).name });
  const choices = shapes.map((shape, i) =>
    el("button", {
      type: "button",
      textContent: capital(shape.name),
      onclick: () => ctx.dispatch({ type: "pick", index: i }),
    }),
  );
  const listen = el("button", {
    type: "button",
    className: "nut phu",
    id: "nghe",
    textContent: "Nghe tên khối",
    hidden: !voice.ready(),
    onclick: () => sayTarget(state),
  });
  const feedback = el("p", {
    className: "phanhoi",
    textContent: "Chạm thẳng vào khối trên màn hình cũng được.",
  });
  feedback.setAttribute("aria-live", "polite");
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Lượt ${play.round + 1} trên ${rounds.length}` }),
    ),
    el("p", { className: "cauhoi" }, "Bé chạm vào ", name),
    el("div", { className: "dapan ba3" }, ...choices),
    listen,
    feedback,
  );
}

function showDone({ ctx }: State) {
  ctx.celebrate(true);
  ctx.sound.play("done");
  const again = el("button", {
    type: "button",
    className: "nut",
    textContent: "Chơi lại",
    onclick: () => ctx.dispatch({ type: "restart" }),
  });
  const art = el("template", { innerHTML: MASCOT }).content;
  const title = el("h2", { textContent: "Bé giỏi quá!" });
  ctx.panel.replaceChildren(
    el(
      "div",
      { className: "xong" },
      art,
      title,
      el("p", { textContent: "Bé đã tìm đúng cả ba khối." }),
      again,
    ),
  );
  again.focus();
}

const focusFirst = (ctx: GameContext) =>
  ctx.panel.querySelector<HTMLButtonElement>(".dapan button")?.focus();

const game: GameModule<State> = {
  async init(ctx) {
    const scene = await buildShapeScene(ctx);
    const voice = createVoice(VOICES, () => {
      const listen = ctx.panel.querySelector<HTMLButtonElement>("#nghe");
      if (listen) listen.hidden = !voice.ready();
    });
    const state: State = { ctx, scene, voice, play: newPlay(), timer: 0 };
    showRound(state);
    return state;
  },
  update(state, dt, t) {
    state.scene.update(dt, t);
  },
  onAction(state, action) {
    const { ctx, play } = state;
    if (action.type === "pick") {
      const next = pickShape(play, rounds, action.index);
      if (next === play) return;
      state.play = next;
      const feedback = ctx.panel.querySelector(".phanhoi");
      if (next.result === "wrong") {
        state.scene.wrong(action.index);
        ctx.sound.play("tap");
        if (feedback) feedback.textContent = "Gần đúng rồi, bé thử lại nhé.";
        return;
      }
      state.scene.right(action.index);
      ctx.sound.play("right");
      ctx.celebrate(true);
      if (feedback) feedback.textContent = "Đúng rồi, bé giỏi quá!";
      state.timer = window.setTimeout(() => ctx.dispatch({ type: "next" }), 2000);
    } else if (action.type === "next") {
      state.play = nextRound(play, rounds);
      if (state.play === play) return;
      ctx.celebrate(false);
      if (state.play.done) {
        state.scene.finish();
        return showDone(state);
      }
      // Giữ con trỏ bàn phím ở đúng nút bé đang đứng.
      const buttons = () => [...ctx.panel.querySelectorAll<HTMLButtonElement>(".dapan button")];
      const at = buttons().indexOf(document.activeElement as HTMLButtonElement);
      showRound(state);
      if (at >= 0) buttons()[at]?.focus();
      sayTarget(state);
    } else {
      clearTimeout(state.timer);
      state.play = newPlay();
      state.scene.reset();
      ctx.celebrate(false);
      showRound(state);
      focusFirst(ctx);
      sayTarget(state);
    }
  },
  dispose(state) {
    clearTimeout(state.timer);
    state.voice.stop();
  },
};

void runGame(game, { poster: POSTER });
