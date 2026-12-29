import type { Metadata } from "next";
import { PromptList } from "@/features/prompts/prompt-list";

export const metadata: Metadata = { title: "Câu lệnh AI mẫu" };

export default function PromptsPage() {
  return (
    <div className="w">
      <div className="hep">
        <div className="dautrang">
          <h1 tabIndex={-1}>Câu lệnh AI mẫu</h1>
          <p>
            Sao chép, điền chỗ trong ngoặc vuông rồi dán vào công cụ AI thầy cô đang dùng. Đừng đưa
            tên hay thông tin học sinh vào.
          </p>
        </div>
        <PromptList />
      </div>
    </div>
  );
}
