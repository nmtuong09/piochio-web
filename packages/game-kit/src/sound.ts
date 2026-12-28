// AS-04: âm thanh tự tạo bằng Web Audio, không cần file.
export type SoundName = "tap" | "right" | "wrong" | "done";

export interface Sound {
  play(name: SoundName): void;
  muted: boolean;
}

/** Mỗi âm là chuỗi nốt [tần số Hz, lúc bắt đầu, độ dài giây]. */
const NOTES: Record<SoundName, [number, number, number][]> = {
  tap: [[660, 0, 0.06]],
  right: [
    [523, 0, 0.12],
    [659, 0.1, 0.12],
    [784, 0.2, 0.22],
  ],
  wrong: [
    [330, 0, 0.16],
    [262, 0.14, 0.24],
  ],
  done: [
    [523, 0, 0.12],
    [659, 0.12, 0.12],
    [784, 0.24, 0.12],
    [1047, 0.36, 0.4],
  ],
};

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let touched = false;
  // Không phát tiếng trước khi người chơi chạm hoặc bấm phím.
  for (const type of ["pointerdown", "keydown"]) {
    addEventListener(type, () => (touched = true), { capture: true, passive: true });
  }
  const sound: Sound = {
    muted: false,
    play(name) {
      if (sound.muted || !touched || typeof AudioContext === "undefined") return;
      context ??= new AudioContext();
      void context.resume();
      const start = context.currentTime + 0.01;
      for (const [frequency, at, length] of NOTES[name]) {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start + at);
        gain.gain.exponentialRampToValueAtTime(0.18, start + at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start + at);
        oscillator.stop(start + at + length + 0.02);
      }
    },
  };
  return sound;
}
