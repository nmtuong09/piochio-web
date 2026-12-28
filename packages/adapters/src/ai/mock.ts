/** AI giả lập (kế hoạch 8.4): không gọi mạng, trả nội dung mẫu sau 2 giây. */
import type { AiPrompt, AiProvider } from "@piochio/core";
import { AiProviderError } from "@piochio/core";

export const MOCK_DELAY_MS = 2000;
const LEVELS = ["Nhận biết", "Thông hiểu", "Vận dụng"] as const;

const activity = (name: string) => ({
  goal: `${name}: học sinh nắm được yêu cầu của hoạt động.`,
  content: `${name}: làm bài trên phiếu, trao đổi theo cặp.`,
  product: "Câu trả lời ghi trên phiếu.",
  steps: "Giao việc, học sinh làm, báo cáo, giáo viên chốt.",
});

function sample(prompt: AiPrompt): unknown {
  const data = prompt.data as Record<string, string>;
  if (prompt.tool === "lesson") {
    return {
      title: data.ten || "Hằng đẳng thức đáng nhớ",
      goals: {
        knowledge: "Nhận biết và viết được ba hằng đẳng thức đầu.",
        ability: "Tư duy và lập luận toán học, giao tiếp toán học.",
        quality: "Chăm chỉ, trung thực khi làm bài.",
      },
      equipment: "Phiếu học tập, máy chiếu.",
      activities: ["Mở đầu", "Hình thành kiến thức mới", "Luyện tập", "Vận dụng"].map(activity),
    };
  }
  if (prompt.tool === "exam") {
    return {
      choices: Array.from({ length: Number(data.tn) }, (_, i) => ({
        question: `Câu ${i + 1}: khai triển (x + ${i + 1})² được kết quả nào?`,
        options: [
          `x² + ${2 * (i + 1)}x + ${(i + 1) ** 2}`,
          `x² + ${(i + 1) ** 2}`,
          `x² - ${2 * (i + 1)}x + ${(i + 1) ** 2}`,
          `2x + ${2 * (i + 1)}`,
        ],
        answer: 0,
        level: LEVELS[i % 3],
      })),
      essays: Array.from({ length: Number(data.tl) }, (_, i) => ({
        question: `Bài ${i + 1}: rút gọn (x + ${i + 2})² - x².`,
        solution: `${2 * (i + 2)}x + ${(i + 2) ** 2}`,
        marking: "Khai triển đúng một nửa điểm, rút gọn đúng một nửa điểm.",
        level: LEVELS[i % 3],
      })),
    };
  }
  return {
    lines: [
      `Khởi động: kể một điều em biết về ${data.topic}.`,
      `Làm cặp: đặt hai câu hỏi về ${data.topic}.`,
      `Kết thúc: vẽ sơ đồ nhỏ về ${data.topic}.`,
    ],
  };
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/** `mode` ép lỗi, chậm quá hạn hoặc trả sai định dạng; chỉ ứng dụng thử gửi được. */
export function mockAiProvider({ delayMs = MOCK_DELAY_MS } = {}): AiProvider {
  return {
    async generate(prompt, { signal }) {
      const { mode } = prompt.data as { mode?: string };
      await wait(mode === "slow" ? 90_000 : delayMs, signal);
      if (mode === "error") throw new AiProviderError("AI giả báo lỗi");
      const output = mode === "bad" ? { wrong: true } : sample(prompt);
      return { output, costVnd: prompt.tool === "demo" ? 100 : 800, model: "mock" };
    },
  };
}
