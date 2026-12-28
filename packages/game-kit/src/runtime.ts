// Chạy một game: nối cảnh, bảng chữ, âm thanh và tin nhắn với trang cha.
import { type BufferGeometry, type Material, Mesh, type Object3D, Scene, Texture } from "three";
import { el } from "./dom.ts";
import { createSound, type Sound } from "./sound.ts";
import { createStage, type Stage, type View } from "./stage.ts";

/** Một đường chung cho chạm vào cảnh, phím và nút chữ. */
export type GameAction = { type: "pick"; index: number } | { type: "next" } | { type: "restart" };

export interface GameContext {
  scene: Scene;
  /** Vùng chữ: câu hỏi, nút, phản hồi. */
  panel: HTMLElement;
  reducedMotion: boolean;
  sound: Sound;
  setView(view: View): void;
  /** Vật chạm được; mỗi vật mang số thứ tự ở `userData.pick`. */
  pickable(objects: Object3D[]): void;
  dispatch(action: GameAction): void;
  celebrate(on: boolean): void;
  /** Cảnh 3D đang chạy và được phép chuyển động; sai thì hiện kết quả ngay, không đợi hình. */
  readonly animated: boolean;
}

export interface GameModule<S> {
  init(ctx: GameContext): Promise<S>;
  update(state: S, dt: number, t: number): void;
  onAction(state: S, action: GameAction): void;
  dispose(state: S): void;
  /** Trang cha mở thẳng một phần của game, ví dụ một thí nghiệm (tin piochio:open). */
  open?(state: S, slug: string): void;
}

export interface GameOptions {
  /** Ảnh tĩnh nhúng sẵn, hiện khi không có WebGL. */
  poster: string;
}

const COLORS = ["var(--mn)", "var(--vang)", "var(--th)", "var(--cs)", "var(--pt)"];

function node(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Thiếu #${id} trong index.html`);
  return found;
}

function freeScene(scene: Scene): void {
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    (object.geometry as BufferGeometry).dispose();
    for (const material of [object.material].flat() as Material[]) {
      for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
      material.dispose();
    }
  });
}

export async function runGame<S>(game: GameModule<S>, { poster }: GameOptions): Promise<void> {
  const host = node("canh");
  const overlay = node("le");
  const scene = new Scene();
  const sound = createSound();
  // Giảm chuyển động: cảnh đứng yên ở một thời điểm, vật nhảy thẳng tới chỗ mới.
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stage: Stage | null = null;
  let state: S | null = null;
  let view: View | null = null;
  let targets: Object3D[] = [];
  const fallback = () => {
    stage?.destroy();
    stage = null;
    host.querySelector("img")?.remove();
    host.prepend(el("img", { src: poster, alt: "" }));
  };
  const ctx: GameContext = {
    scene,
    panel: node("bang"),
    reducedMotion,
    sound,
    get animated() {
      return stage !== null && !reducedMotion;
    },
    setView(next) {
      view = next;
      stage?.setView(next);
    },
    pickable(objects) {
      targets = objects;
      stage?.pickable(objects);
    },
    dispatch(action) {
      if (state !== null) game.onAction(state, action);
    },
    celebrate(on) {
      if (!on) return overlay.replaceChildren();
      if (overlay.firstChild) return;
      const confetti = el("div", { className: "phao" });
      confetti.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 28; i++) {
        const piece = el("i");
        piece.style.left = `${(i * 37) % 100}%`;
        piece.style.background = COLORS[i % 5] as string;
        piece.style.animationDelay = `${(i % 7) * 0.09}s`;
        confetti.append(piece);
      }
      overlay.append(confetti);
    },
  };

  // Chữ vẽ lên canvas nên phải có phông trước khi dựng cảnh.
  await document.fonts.load('800 120px "Baloo 2"', "ĐÍCH").catch(() => {});
  state = await game.init(ctx);
  const ready = state;
  stage = createStage({
    host,
    scene,
    frame: (dt, t) => game.update(ready, dt, reducedMotion ? 1.2 : t),
    pick: (index) => ctx.dispatch({ type: "pick", index }),
    lost: fallback,
  });
  if (stage) {
    if (view) stage.setView(view);
    stage.pickable(targets);
  } else {
    fallback();
  }

  const mute = el("button", { type: "button", className: "tieng", textContent: "Tắt tiếng" });
  mute.onclick = () => {
    sound.muted = !sound.muted;
    mute.textContent = sound.muted ? "Bật tiếng" : "Tắt tiếng";
  };
  // Đặt sau bảng chữ để phím Tab đầu tiên vào câu trả lời.
  node("bang").after(mute);

  const resume = () => stage?.resume();
  addEventListener("message", (event) => {
    if (event.source !== window.parent) return;
    if (event.data?.type === "piochio:pause") stage?.pause();
    if (event.data?.type === "piochio:open" && typeof event.data.slug === "string") {
      game.open?.(ready, event.data.slug);
    }
  });
  for (const type of ["pointerdown", "keydown", "wheel", "focus"]) {
    addEventListener(type, resume, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stage?.pause();
    else resume();
  });
  addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    game.dispose(ready);
    freeScene(scene);
    stage?.destroy();
    stage = null;
  });
  parent.postMessage({ type: "piochio:ready" }, "*");
}
