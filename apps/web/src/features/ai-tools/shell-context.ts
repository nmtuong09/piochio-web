"use client";

import { createContext, use } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { ToolDef } from "./tool-def";
import type { useToolRun } from "./use-tool-run";

export type Shell = {
  // biome-ignore lint/suspicious/noExplicitAny: mỗi công cụ có kiểu biểu mẫu và kết quả riêng
  tool: ToolDef<any, any>;
  // biome-ignore lint/suspicious/noExplicitAny: như trên
  form: UseFormReturn<any>;
  // biome-ignore lint/suspicious/noExplicitAny: như trên
  run: ReturnType<typeof useToolRun<any, any>>;
  isGuest: boolean;
  clearDraft: () => void;
  /** Mã bản đã lưu của bản đang xem. */
  docId: string | undefined;
  setDocId: (id: string | undefined) => void;
  /** Bản lúc mở lại, để biết có gì chưa lưu. */
  opened: unknown;
};

export const ShellContext = createContext<Shell | null>(null);
export function useShell() {
  const shell = use(ShellContext);
  if (!shell) throw new Error("Phải đặt trong ToolShell");
  return shell;
}
