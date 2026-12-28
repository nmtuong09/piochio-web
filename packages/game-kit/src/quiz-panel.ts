// Bảng câu hỏi và điểm dùng chung.
import { el } from "./dom.ts";
import type { Question, Quiz } from "./quiz.ts";
import type { GameContext } from "./runtime.ts";

/** Vẽ câu đang hỏi, chưa trả lời. */
export function showQuestion(ctx: GameContext, questions: readonly Question[], quiz: Quiz): void {
  const question = questions[quiz.index];
  if (!question) return;
  const [text, choices] = question;
  const buttons = choices.map((choice, i) =>
    el("button", {
      type: "button",
      textContent: choice,
      onclick: () => ctx.dispatch({ type: "pick", index: i }),
    }),
  );
  const feedback = el("p", { className: "phanhoi" });
  feedback.setAttribute("aria-live", "polite");
  ctx.panel.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Câu ${quiz.index + 1} trên ${questions.length}` }),
      el("span", { id: "dung", textContent: `Đúng ${quiz.score}` }),
    ),
    el("p", { className: "cauhoi", textContent: text }),
    el("div", { className: "dapan" }, ...buttons),
    el("div", { className: "traloi" }, feedback),
  );
}

/** Khóa đáp án, hiện cách làm và nút "Tiếp". */
export function showAnswer(ctx: GameContext, questions: readonly Question[], quiz: Quiz): void {
  const question = questions[quiz.index];
  if (!question || quiz.picked === null) return;
  const [, , right, explain] = question;
  ctx.panel.querySelectorAll<HTMLButtonElement>(".dapan button").forEach((button, i) => {
    button.disabled = true;
    button.className = i === right ? "dung" : i === quiz.picked ? "sai" : "";
  });
  const score = ctx.panel.querySelector("#dung");
  if (score) score.textContent = `Đúng ${quiz.score}`;
  const good = quiz.picked === right;
  ctx.panel
    .querySelector(".phanhoi")
    ?.append(el("b", { textContent: good ? "Đúng rồi!" : "Chưa đúng, xem lại nhé" }), explain);
  const next = el("button", {
    type: "button",
    className: "nut",
    textContent: "Tiếp",
    onclick: () => ctx.dispatch({ type: "next" }),
  });
  ctx.panel.querySelector(".traloi")?.append(next);
  ctx.celebrate(good);
  ctx.sound.play(good ? "right" : "wrong");
  // Nút đáp án đã khóa, đưa con trỏ bàn phím sang "Tiếp".
  next.focus();
}

/** Kết quả cuối ván. `mascot` là SVG của trang, đóng gói sẵn trong game. */
export function showResult(ctx: GameContext, total: number, score: number, mascot: string): void {
  ctx.celebrate(true);
  ctx.sound.play("done");
  const again = el("button", {
    type: "button",
    className: "nut",
    textContent: "Chơi lại",
    onclick: () => ctx.dispatch({ type: "restart" }),
  });
  const title = el("h2", { id: "ketqua", textContent: `Đúng ${score} trên ${total} câu` });
  const note = el("p", {
    textContent: score === total ? "Giỏi quá, không sai câu nào." : "Chơi lại để đúng hết nhé.",
  });
  const art = el("template", { innerHTML: mascot }).content;
  ctx.panel.replaceChildren(el("div", { className: "xong" }, art, title, note, again));
  again.setAttribute("aria-describedby", "ketqua");
  again.focus();
}

/** Đưa con trỏ về đáp án đầu sau khi sang câu mới. */
export const focusFirstChoice = (ctx: GameContext) =>
  ctx.panel.querySelector<HTMLButtonElement>(".dapan button")?.focus();
