"use client";

/** Ô của biểu mẫu khu nhóm: ô còn thiếu chỉ viền đỏ, câu chữ nằm ở phần Đăng. */
import type { Gap } from "@piochio/contracts";
import { createContext, type ReactNode, use, useId, useRef } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";

export const GapsContext = createContext<Gap[]>([]);
const useMissing = (name?: string) => use(GapsContext).some((gap) => gap.field === name);

export function Row({
  label,
  name,
  hint,
  children,
}: {
  label: string;
  name?: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={useMissing(name) ? "o sai" : "o"} data-field={name}>
      <label className="nhan" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint && <small>{hint}</small>}
    </div>
  );
}

/** Nhóm nút chọn một (radio) hoặc nhiều (checkbox). */
export function Choices({
  label,
  name,
  options,
  multiple,
  field,
  hint,
}: {
  label: string;
  name?: string;
  options: Record<string, string>;
  multiple?: boolean;
  field: UseFormRegisterReturn;
  hint?: string;
}) {
  return (
    <fieldset
      className={useMissing(name) ? "o sai" : "o"}
      style={{ border: 0, padding: 0, minWidth: 0 }}
      data-field={name}
    >
      <legend className="nhan">{label}</legend>
      <div className="chon">
        {Object.entries(options).map(([value, text]) => (
          <label key={value}>
            <input type={multiple ? "checkbox" : "radio"} value={value} {...field} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {hint && <small className="goiy">{hint}</small>}
    </fieldset>
  );
}

/** Ô chọn file của bản mẫu. Không có `onPick` thì chỉ báo là chưa nhận file (bài blog, G4). */
export function FileBox({
  title,
  note,
  action,
  name,
  accept,
  onPick,
  children,
}: {
  title: string;
  note: string;
  action: string;
  name?: string;
  accept?: string;
  onPick?: (files: File[]) => void;
  children?: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const missing = useMissing(name);
  return (
    <div className={missing ? "tep sai" : "tep"} data-field={name}>
      <p className="dam">{title}</p>
      <p className="phu nho" style={{ margin: "4px 0 12px" }}>
        {note}
      </p>
      {children}
      <Button
        variant="outline"
        onClick={() => (onPick ? input.current?.click() : showToast("Bản mẫu chưa nhận file"))}
      >
        {action}
      </Button>
      {onPick && (
        <input
          ref={input}
          type="file"
          accept={accept}
          multiple={name === "image"}
          aria-label={title}
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            onPick([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      )}
    </div>
  );
}
