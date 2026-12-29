import { MASCOT, POSTER } from "virtual:data";
import {
  board,
  el,
  type GameContext,
  type GameModule,
  type Row,
  record,
  runGame,
  teamPicker,
} from "@piochio/game-kit";
import data from "./pairs.json";
import { done, flip, missed, newPlay, type Play, pass } from "./rules.ts";
import { buildTowerScene } from "./scene.ts";

const pairs = data.pairs as [string, string][];

interface State {
  ctx: GameContext;
  scene: Awaited<ReturnType<typeof buildTowerScene>>;
  teams: [string, string];
  /** `null` là đang ở màn chọn đội. */
  play: Play | null;
  rows: Row[];
}

const button = (textContent: string, onclick: () => void, className = "nut") =>
  el("button", { type: "button", className, textContent, onclick });

function showSetup(state: State, focus = false) {
  const start = button("Bắt đầu", () => state.ctx.dispatch({ type: "next" }));
  state.ctx.panel.replaceChildren(
    el("p", {
      className: "cauhoi",
      textContent: "Lật hai thẻ: đa thức và dạng phân tích của nó. Đúng cặp thì được lật tiếp.",
    }),
    teamPicker(state.teams, () => showSetup(state)),
    start,
    ...(state.rows.length ? [board(state.rows)] : []),
  );
  if (focus) start.focus();
}

function showCards(state: State, focus?: number) {
  const { ctx, play, teams, scene } = state;
  if (!play) return;
  scene.scores(play.scores);
  const cards = play.cards.map((card, i) => {
    const found = play.found.includes(card.pair);
    const up = found || play.open.includes(i);
    const one = button(
      up ? card.text : "?",
      () => ctx.dispatch({ type: "pick", index: i }),
      found ? "the xong-the" : up ? "the ngua" : "the",
    );
    one.setAttribute("aria-label", up ? card.text : `Thẻ số ${i + 1}`);
    // Không khóa bằng `disabled`, để tiêu điểm bàn phím không bị mất.
    one.setAttribute("aria-disabled", String(up || missed(play)));
    return one;
  });
  const feedback = el("p", {
    className: "phanhoi",
    textContent: missed(play)
      ? "Chưa đúng cặp. Cả lớp nhớ chỗ hai thẻ nhé."
      : `Lượt của ${teams[play.turn]}.`,
  });
  feedback.setAttribute("aria-live", "polite");
  const go = button("Úp lại, đổi lượt", () => ctx.dispatch({ type: "next" }));
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `${teams[0]}: ${play.scores[0]}` }),
      el("span", { textContent: `${teams[1]}: ${play.scores[1]}` }),
    ),
    el("div", { className: "bai" }, ...cards),
    el("div", { className: "traloi" }, feedback, ...(missed(play) ? [go] : [])),
  );
  if (missed(play)) go.focus();
  else if (focus !== undefined) cards[focus]?.focus();
}

function showDone(state: State) {
  const { ctx, play, teams, scene } = state;
  if (!play) return;
  const [a, b] = play.scores;
  state.rows = record(state.rows, teams, play.scores);
  scene.scores(play.scores);
  scene.finish();
  ctx.celebrate(a !== b);
  ctx.sound.play("done");
  const again = button("Trận mới", () => ctx.dispatch({ type: "restart" }));
  ctx.panel.replaceChildren(
    el(
      "div",
      { className: "xong" },
      el("template", { innerHTML: MASCOT }).content,
      el("h2", { textContent: a === b ? "Hòa nhau!" : `${teams[a > b ? 0 : 1]} thắng!` }),
      board(state.rows),
      again,
    ),
  );
  again.focus();
}

const game: GameModule<State> = {
  async init(ctx) {
    const state: State = {
      ctx,
      scene: await buildTowerScene(ctx),
      teams: ["Đội Rồng", "Đội Hổ"],
      play: null,
      rows: [],
    };
    state.scene.scores([0, 0]);
    showSetup(state);
    return state;
  },
  update(state, dt) {
    state.scene.update(dt);
  },
  onAction(state, action) {
    const { ctx, play } = state;
    if (action.type === "pick") {
      if (!play) return;
      state.play = flip(play, action.index);
      if (state.play === play) return;
      const matched = state.play.found.length > play.found.length;
      ctx.sound.play(matched ? "right" : missed(state.play) ? "wrong" : "tap");
      if (done(state.play)) return showDone(state);
      showCards(state, action.index);
    } else if (action.type === "next") {
      state.play = play ? pass(play) : newPlay(pairs);
      if (state.play === play) return;
      showCards(state, 0);
    } else {
      state.play = null;
      state.scene.scores([0, 0]);
      state.scene.reset();
      ctx.celebrate(false);
      showSetup(state, true);
    }
  },
  dispose() {},
};

void runGame(game, { poster: POSTER });
