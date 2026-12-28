"use client";

import { useId } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

/** Nhóm nút chọn một, kiểu `.chon` của bản mẫu. */
export function ChoiceGroup({
  label,
  options,
  field,
  error,
}: {
  label: string;
  options: Record<string, string>;
  field: UseFormRegisterReturn;
  error?: string;
}) {
  const id = useId();
  return (
    <div className={error ? "o sai" : "o"}>
      <span className="nhan" id={id}>
        {label}
      </span>
      <div
        className="chon"
        role="radiogroup"
        aria-labelledby={id}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {Object.entries(options).map(([value, text]) => (
          <label key={value}>
            <input type="radio" value={value} {...field} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className="loi" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
