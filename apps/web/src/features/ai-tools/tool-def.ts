import type { DocumentTool } from "@piochio/contracts";
import type { ReactNode } from "react";
import type { FieldValues, Path, Resolver } from "react-hook-form";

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
  /** Loại bài khi lưu vào "Bài của tôi". Không có thì không lưu được. */
  save?: DocumentTool;
  /** Tự soạn: các ô phải chọn trước, và khung trống dựng từ biểu mẫu. */
  blank?: { fields: Path<V>[]; make: (values: V) => Out };
  /** Việc làm thêm với bản đang xem, đặt dưới nút tải. */
  extra?: (output: Out) => ReactNode;
};
