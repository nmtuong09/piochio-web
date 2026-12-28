// Đọc tên khối bằng tiếng Việt: file thu âm nếu có, không thì giọng tiếng Việt có sẵn trên máy.
// Máy không có cả hai thì thôi: tên khối luôn hiện bằng chữ.

export interface Voice {
  /** Có cách nào đọc được không. */
  ready(): boolean;
  say(audio: string, text: string): void;
  stop(): void;
}

export function createVoice(files: Record<string, string>, onReady: () => void): Voice {
  const speech = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
  const vietnamese = () => speech?.getVoices().find((voice) => voice.lang.startsWith("vi"));
  speech?.addEventListener("voiceschanged", onReady);
  let context: AudioContext | null = null;
  let source: AudioBufferSourceNode | null = null;

  const stop = () => {
    speech?.cancel();
    source?.stop();
    source = null;
  };
  // Giải mã từ base64 rồi phát bằng Web Audio: CSP của khung không cho tải media.
  const play = async (url: string) => {
    context ??= new AudioContext();
    await context.resume();
    const binary = atob(url.slice(url.indexOf(",") + 1));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const next = context.createBufferSource();
    next.buffer = await context.decodeAudioData(bytes.buffer);
    next.connect(context.destination);
    source = next;
    next.start();
  };

  return {
    ready: () => Object.keys(files).length > 0 || vietnamese() !== undefined,
    say(audio, text) {
      stop();
      const file = files[audio];
      if (file) return void play(file).catch(() => {});
      const voice = vietnamese();
      if (!speech || !voice) return;
      const words = new SpeechSynthesisUtterance(text);
      words.voice = voice;
      words.lang = voice.lang;
      words.rate = 0.9;
      speech.speak(words);
    },
    stop,
  };
}
