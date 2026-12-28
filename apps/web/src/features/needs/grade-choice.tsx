import { GRADES } from "@piochio/contracts";
import { useId } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

export function GradeChoice({ field, error }: { field: UseFormRegisterReturn; error?: string }) {
  const id = useId();
  return (
    <div className={error ? "o sai" : "o"}>
      <span className="nhan" id={id}>
        Cấp học
      </span>
      <div
        className="chon"
        role="radiogroup"
        aria-labelledby={id}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {Object.entries(GRADES).map(([code, label]) => (
          <label key={code}>
            <input type="radio" value={code} {...field} />
            <span>{label}</span>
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
