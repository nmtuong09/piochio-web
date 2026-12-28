"use client";

import { type ComponentProps, type ReactNode, useId, useState } from "react";

type Common = { label: ReactNode; error?: string; hint?: ReactNode; hideLabel?: boolean };
type Aria = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

/** Khung một ô nhập: nhãn, ô, gợi ý, lỗi. Lỗi được nối vào ô bằng aria-describedby. */
export function Field({
  label,
  error,
  hint,
  hideLabel,
  name,
  children,
}: Common & { name?: string; children: (aria: Aria) => ReactNode }) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className={error ? "o sai" : "o"} data-field={name}>
      <label className={hideLabel ? "sr" : "nhan"} htmlFor={id}>
        {label}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": described || undefined })}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && (
        <p className="loi" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  error,
  hint,
  hideLabel,
  type = "text",
  ...props
}: Common & ComponentProps<"input">) {
  return (
    <Field label={label} error={error} hint={hint} hideLabel={hideLabel} name={props.name}>
      {(aria) => <input type={type} {...aria} {...props} />}
    </Field>
  );
}

/** Có `maxLength` thì hiện số ký tự đã gõ. */
export function TextArea({
  label,
  error,
  hint,
  hideLabel,
  onChange,
  ...props
}: Common & ComponentProps<"textarea">) {
  const [length, setLength] = useState(String(props.defaultValue ?? "").length);
  const used = props.value === undefined ? length : String(props.value).length;
  const counter = props.maxLength ? `${used}/${props.maxLength} ký tự` : null;
  return (
    <Field
      label={label}
      error={error}
      hideLabel={hideLabel}
      name={props.name}
      hint={
        hint && counter ? (
          <>
            {hint} {counter}
          </>
        ) : (
          (hint ?? counter)
        )
      }
    >
      {(aria) => (
        <textarea
          {...aria}
          {...props}
          onChange={(event) => {
            setLength(event.target.value.length);
            onChange?.(event);
          }}
        />
      )}
    </Field>
  );
}

export function Select({
  label,
  error,
  hint,
  hideLabel,
  children,
  ...props
}: Common & ComponentProps<"select">) {
  return (
    <Field label={label} error={error} hint={hint} hideLabel={hideLabel} name={props.name}>
      {(aria) => (
        <select {...aria} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function Checkbox({ children, ...props }: ComponentProps<"input">) {
  return (
    <label className="tich">
      <input type="checkbox" {...props} />
      <span>{children}</span>
    </label>
  );
}
