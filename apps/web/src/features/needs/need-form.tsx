"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AREAS, type NeedInput, needSchema, SUBJECTS } from "@piochio/contracts";
import { useForm } from "react-hook-form";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { showToast } from "@/ui/toast";
import { GradeChoice } from "./grade-choice";

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([code, label]) => (
    <option key={code} value={code}>
      {label}
    </option>
  ));

export function NeedForm({
  contactEmail,
  onSent,
  onLimit,
}: {
  contactEmail: string;
  onSent: () => void;
  onLimit: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NeedInput>({
    resolver: zodResolver(needSchema),
    mode: "onTouched",
    defaultValues: { topic: "", description: "", email: "" },
  });
  const send = async (input: NeedInput) => {
    const response = await fetch("/api/needs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    }).catch(() => null);
    if (response?.ok) return onSent();
    const body = await response?.json().catch(() => null);
    // Có `retryAt` là chạm trần theo giờ của cả trang, không phải 3 lần một ngày của thầy cô.
    if (body?.retryAt) return showToast("Trang đang nhận nhiều nhu cầu. Thầy cô gửi lại sau nhé.");
    if (response?.status === 429) return onLimit();
    showToast(body?.message ?? "Chưa gửi được. Kiểm tra mạng rồi thử lại.");
  };
  return (
    <form className="form" noValidate onSubmit={handleSubmit(send)}>
      <GradeChoice error={errors.grade?.message} field={register("grade")} />
      <Field label="Môn hoặc lĩnh vực" error={errors.topic?.message}>
        {(aria) => (
          <select {...aria} {...register("topic")}>
            <option value="">Chọn một mục</option>
            <optgroup label="Môn">{options(SUBJECTS)}</optgroup>
            <optgroup label="Lĩnh vực mầm non">{options(AREAS)}</optgroup>
          </select>
        )}
      </Field>
      <Field label="Mô tả thứ thầy cô cần" error={errors.description?.message}>
        {(aria) => (
          <textarea
            {...aria}
            maxLength={1000}
            placeholder="Ví dụ: game ôn bảng tuần hoàn, chơi được cả lớp trên một màn hình"
            {...register("description")}
          />
        )}
      </Field>
      <Field
        label="Email, nếu muốn nhóm trả lời"
        error={errors.email?.message}
        hint={`Chỉ dùng để trả lời thầy cô về nhu cầu này. Tự xóa sau 12 tháng. Muốn xóa sớm, viết tới ${contactEmail}.`}
      >
        {(aria) => <input type="email" autoComplete="email" {...aria} {...register("email")} />}
      </Field>
      <p className="bao t nho">Đừng ghi tên hay thông tin của học sinh.</p>
      <Button type="submit" size="large" disabled={isSubmitting}>
        Gửi cho nhóm
      </Button>
    </form>
  );
}
