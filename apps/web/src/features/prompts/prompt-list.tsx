"use client";

import { copyText } from "@/lib/copy";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { PROMPT_GROUPS } from "./prompts";

export function PromptList() {
  return PROMPT_GROUPS.map((group) => (
    <section key={group.title} style={{ marginTop: 32 }}>
      <h2>{group.title}</h2>
      <ul className="viec" style={{ marginTop: 14 }}>
        {group.prompts.map((prompt) => (
          <li key={prompt.name}>
            <b>{prompt.name}</b>
            <p style={{ margin: "8px 0 12px" }}>{prompt.text}</p>
            <Button
              variant="outline"
              aria-label={`Sao chép câu lệnh ${prompt.name}`}
              onClick={async () =>
                showToast(
                  (await copyText(prompt.text))
                    ? "Đã sao chép"
                    : "Chưa sao chép được. Thầy cô bôi đen rồi chép.",
                )
              }
            >
              Sao chép
            </Button>
          </li>
        ))}
      </ul>
    </section>
  ));
}
