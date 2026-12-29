import { MASCOT, POSTER } from "virtual:data";
import {
  board,
  el,
  type GameContext,
  type GameModule,
  type Question,
  type Row,
  record,
  runGame,
  teamPicker,
} from "@piochio/game-kit";
import { answer, newPlay, next, type Play } from "./rules.ts";
import { buildRopeScene } from "./scene.ts";
import data from "./sets.json";

const sets = data.sets as unknown as Record<string, Question[]>;
const SET_NAMES = Object.keys(sets);

interface State {
  ctx: GameContext;
  scene: Awaited<ReturnType<typeof buildRopeScene>>;
  teams: [string, string];
  set: string;
  /** `null` là đang ở màn chọn đội. */
  play: Play | null;
  rows: Row[];
}

const questions = (state: State) => sets[state.set] as Question[];
const button = (textContent: string, onclick: () => void, className = "nut") =>
  el("button", { type: "button", className, textContent, onclick });

function showSetup(state: State, focus = false) {
  const subject = el(
    "select",
    { className: "bo" },
    ...SET_NAMES.map((name) => el("option", { value: name, textContent: name })),
  );
  subject.value = state.set;
  subject.setAttribute("aria-label", "Bộ câu hỏi");
  subject.onchange = () => {
    state.set = subject.value;
  };
  const start = button("Bắt đầu", () => state.ctx.dispatch({ type: "next" }));
  state.ctx.panel.replaceChildren(
    el("p", {
      className: "cauhoi",
      textContent: "Hai đội cùng trả lời, đúng trước kéo dây về mình.",
    }),
    teamPicker(state.teams, () => showSetup(state)),
    el("div", { className: "doi" }, subject),
    start,
    ...(state.rows.length ? [board(state.rows)] : []),
  );
  if (focus) start.focus();
}

function showQuestion(state: State) {
  const { ctx, play, teams } = state;
  if (!play) return;
  const [text, choices, rightIndex, explain] = questions(state)[play.question] as Question;
  const column = (team: 0 | 1) =>
    el(
      "div",
      { className: `cot cot${team}` },
      el("h2", { textContent: `${teams[team]}: ${play.scores[team]}` }),
      ...choices.map((choice, i) => {
        const one = button(
          choice,
          () => ctx.dispatch({ type: "pick", index: team * 4 + i }),
          "chon",
        );
        one.setAttribute("aria-label", `${teams[team]}: ${choice}`);
        one.disabled = play.taken !== null || play.locked[team];
        return one;
      }),
    );
  const message =
    play.taken === null
      ? play.locked[0] || play.locked[1]
        ? `${teams[play.locked[0] ? 0 : 1]} chưa đúng, đội kia còn cơ hội.`
        : "Đội nào đúng trước thì kéo được dây."
      : `${play.taken === "none" ? "Chưa đội nào đúng." : `${teams[play.taken]} giành câu này!`} Đáp án: ${choices[rightIndex]}. ${explain}`;
  const feedback = el("p", { className: "phanhoi", textContent: message });
  feedback.setAttribute("aria-live", "polite");
  const go = button("Tiếp", () => ctx.dispatch({ type: "next" }));
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Câu ${play.question + 1} trên ${play.total}` }),
      el("span", { textContent: state.set }),
    ),
    el("p", { className: "cauhoi", textContent: text }),
    el("div", { className: "haidoi" }, column(0), column(1)),
    el("div", { className: "traloi" }, feedback, ...(play.taken === null ? [] : [go])),
  );
  if (play.taken !== null) go.focus();
}

function showDone(state: State) {
  const { ctx, play, teams, scene } = state;
  if (!play) return;
  const winner = play.rope === 0 ? null : play.rope < 0 ? 0 : 1;
  state.rows = record(state.rows, teams, play.scores);
  scene.finish(winner);
  ctx.celebrate(winner !== null);
  ctx.sound.play("done");
  const again = button("Trận mới", () => ctx.dispatch({ type: "restart" }));
  ctx.panel.replaceChildren(
    el(
      "div",
      { className: "xong" },
      el("template", { innerHTML: MASCOT }).content,
      el("h2", { textContent: winner === null ? "Hòa nhau!" : `${teams[winner]} thắng!` }),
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
      scene: await buildRopeScene(ctx),
      teams: ["Đội Rồng", "Đội Hổ"],
      set: SET_NAMES[0] as string,
      play: null,
      rows: [],
    };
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
      const team = action.index < 4 ? 0 : 1;
      const right = action.index % 4 === (questions(state)[play.question] as Question)[2];
      state.play = answer(play, team, right);
      if (state.play === play) return;
      ctx.sound.play(right ? "right" : "wrong");
      state.scene.pull(state.play.rope);
      showQuestion(state);
    } else if (action.type === "next") {
      state.play = play ? next(play) : newPlay(questions(state).length);
      if (state.play === play) return;
      if (state.play.done) return showDone(state);
      showQuestion(state);
    } else {
      state.play = null;
      state.scene.pull(0);
      state.scene.reset();
      ctx.celebrate(false);
      showSetup(state, true);
    }
  },
  dispose() {},
};

void runGame(game, { poster: POSTER });
