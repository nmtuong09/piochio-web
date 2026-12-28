/** Gọi cửa AI của máy chủ (kế hoạch 8.3). */
import type { AiToolKey } from "@piochio/contracts";

export class ToolError extends Error {
  readonly code: string;
  readonly resetAt: string;
  constructor(code: string, message = "", resetAt = "") {
    super(message);
    this.code = code;
    this.resetAt = resetAt;
  }
}

export async function callAi(toolKey: AiToolKey, input: unknown, signal: AbortSignal) {
  const response = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ toolKey, input, idempotencyKey: crypto.randomUUID() }),
    signal,
  });
  const body = await response.json();
  if (!response.ok) throw new ToolError(body.code, body.message, body.resetAt);
  return body.output as unknown;
}
