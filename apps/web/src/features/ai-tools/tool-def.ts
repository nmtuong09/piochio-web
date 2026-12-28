import type { FieldValues, Resolver } from "react-hook-form";

/** Phần khác nhau giữa các công cụ soạn: chữ, biểu mẫu và cách gọi AI. */
export type ToolDef<V extends FieldValues, Out> = {
  key: string;
  resolver: Resolver<V>;
  defaults: V;
  trail: { label: string; href?: string }[];
  title: string;
  intro: string;
  submitLabel: string;
  runningTitle: string;
  resultTitle: string;
  /** Lời nhắc trên bản kết quả: câu đậm rồi câu thường. */
  warning: [string, string];
  editLabel: string;
  wordNote: string;
  documentClass: string;
  guest: { title: string; text: string };
  generate: (values: V, signal: AbortSignal) => Promise<Out>;
  /** API xuất Word cho bản đã soạn. */
  wordPath: string;
  sample: (values: V) => Out;
};
