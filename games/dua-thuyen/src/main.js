import { MASCOT, QUESTIONS, TRANH } from "virtual:data";
import { mo } from "./scene.js";

const COLORS = ["var(--mn)", "var(--vang)", "var(--th)", "var(--cs)", "var(--pt)"];
const canh = document.getElementById("canh");
const bang = document.getElementById("bang");
const le = document.getElementById("le");

let scene = null;
let index = 0;
let score = 0;
let picked = null;

/** Tạo phần tử. Chữ luôn đi qua textContent. */
function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function celebrate(on) {
  if (!on) return le.replaceChildren();
  if (le.firstChild) return;
  const phao = el("div", { className: "phao" });
  phao.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement("i");
    piece.style.left = `${(i * 37) % 100}%`;
    piece.style.background = COLORS[i % 5];
    piece.style.animationDelay = `${(i % 7) * 0.09}s`;
    phao.append(piece);
  }
  le.append(phao);
}

function showQuestion() {
  const [text, choices] = QUESTIONS[index];
  const buttons = choices.map((choice, i) =>
    el("button", { type: "button", textContent: choice, onclick: () => answer(i) }),
  );
  const feedback = el("p", { className: "phanhoi" });
  feedback.setAttribute("aria-live", "polite");
  bang.replaceChildren(
    el(
      "p",
      { className: "diem" },
      el("span", { textContent: `Câu ${index + 1} trên ${QUESTIONS.length}` }),
      el("span", { id: "dung", textContent: `Đúng ${score}` }),
    ),
    el("p", { className: "cauhoi", textContent: text }),
    el("div", { className: "dapan" }, ...buttons),
    el("div", { className: "traloi" }, feedback),
  );
}

function answer(choice) {
  if (picked !== null) return;
  const [, , right, explain] = QUESTIONS[index];
  picked = choice;
  if (choice === right) score++;
  // Thuyền cập nhật ngay khi trả lời.
  scene?.dat({ d: score, c: index + 1 });
  bang.querySelectorAll(".dapan button").forEach((button, i) => {
    button.disabled = true;
    button.className = i === right ? "dung" : i === choice ? "sai" : "";
  });
  document.getElementById("dung").textContent = `Đúng ${score}`;
  bang
    .querySelector(".phanhoi")
    .append(
      el("b", { textContent: choice === right ? "Đúng rồi!" : "Chưa đúng, xem lại nhé" }),
      explain,
    );
  const nextButton = el("button", {
    type: "button",
    className: "nut",
    textContent: "Tiếp",
    onclick: next,
  });
  bang.querySelector(".traloi").append(nextButton);
  celebrate(choice === right);
  // Nút đáp án đã khóa, đưa con trỏ bàn phím sang "Tiếp".
  nextButton.focus();
}

function next() {
  picked = null;
  index++;
  if (index < QUESTIONS.length) {
    celebrate(false);
    showQuestion();
    bang.querySelector(".dapan button").focus();
    return;
  }
  celebrate(true);
  const mascot = el("template", { innerHTML: MASCOT }).content;
  const again = el("button", {
    type: "button",
    className: "nut",
    textContent: "Chơi lại",
    onclick: restart,
  });
  const title = el("h2", { textContent: `Đúng ${score} trên ${QUESTIONS.length} câu` });
  const note = el("p", {
    textContent:
      score === QUESTIONS.length ? "Giỏi quá, không sai câu nào." : "Chơi lại để đúng hết nhé.",
  });
  bang.replaceChildren(el("div", { className: "xong" }, mascot, title, note, again));
  again.setAttribute("aria-describedby", "ketqua");
  title.id = "ketqua";
  again.focus();
}

function restart() {
  index = 0;
  score = 0;
  picked = null;
  scene?.dat({ c: 0, d: 0 });
  celebrate(false);
  showQuestion();
  bang.querySelector(".dapan button").focus();
}

function fallback() {
  scene?.huy();
  scene = null;
  canh.replaceChildren(el("img", { src: TRANH, alt: "" }));
}

async function start() {
  showQuestion();
  // Chữ "ĐÍCH" vẽ lên canvas nên phải có phông trước khi dựng cảnh.
  await document.fonts.load('800 120px "Baloo 2"', "ĐÍCH").catch(() => {});
  try {
    scene = mo(canh);
  } catch {
    scene = null;
  }
  if (scene) {
    scene.dat({ c: index + (picked === null ? 0 : 1), d: score });
    scene.canvas.addEventListener("webglcontextlost", fallback);
  } else {
    fallback();
  }
  parent.postMessage({ type: "piochio:ready" }, "*");
}

const resume = () => scene?.chayTiep();
addEventListener("message", (event) => {
  if (event.source !== window.parent) return;
  if (event.data?.type === "piochio:pause") scene?.tamDung();
});
for (const type of ["pointerdown", "keydown", "wheel", "focus"]) {
  addEventListener(type, resume, { capture: true, passive: true });
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) resume();
});

start();
