"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type CommentInput, commentSchema } from "@piochio/contracts";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/ui/button";

/** Biểu mẫu viết hoặc sửa bình luận. */
export function CommentForm({
  initial = "",
  editing = false,
  onSend,
}: {
  initial?: string;
  editing?: boolean;
  /** Trả `false` là chưa gửi được: giữ nguyên chữ. */
  onSend: (text: string) => Promise<boolean>;
}) {
  const id = useId();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommentInput>({
    resolver: zodResolver(commentSchema),
    mode: "onTouched",
    defaultValues: { text: initial },
  });
  const send = async ({ text }: CommentInput) => {
    if (await onSend(text)) reset({ text: editing ? text : "" });
  };
  const described = [!editing && `${id}-hint`, errors.text && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <form noValidate onSubmit={handleSubmit(send)} style={editing ? undefined : { marginTop: 14 }}>
      <div className={errors.text ? "o sai" : "o"}>
        <label className={editing ? "sr" : "nhan"} htmlFor={id}>
          {editing ? "Bình luận" : "Viết bình luận"}
        </label>
        <textarea
          id={id}
          maxLength={1000}
          style={editing ? undefined : { minHeight: 96 }}
          aria-invalid={Boolean(errors.text)}
          aria-describedby={described || undefined}
          {...register("text")}
        />
        {!editing && (
          <small id={`${id}-hint`}>Chỉ có chữ, tối đa 1.000 ký tự, không chèn link.</small>
        )}
        {errors.text && (
          <p className="loi" id={`${id}-error`}>
            {errors.text.message}
          </p>
        )}
      </div>
      <Button type="submit" aria-busy={isSubmitting} disabled={isSubmitting}>
        {editing ? "Lưu" : "Gửi bình luận"}
      </Button>
    </form>
  );
}
