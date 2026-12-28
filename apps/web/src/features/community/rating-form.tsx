"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type RatingInput, ratingSchema } from "@piochio/contracts";
import { useController, useForm } from "react-hook-form";
import { Button } from "@/ui/button";

export function RatingForm({
  initial,
  onSend,
}: {
  /** Đánh giá đã gửi trước đó, để sửa. */
  initial?: RatingInput | undefined;
  onSend: (rating: RatingInput) => Promise<void>;
}) {
  const { register, control, handleSubmit } = useForm<RatingInput>({
    resolver: zodResolver(ratingSchema),
    defaultValues: initial ?? { text: "" },
  });
  const { field, fieldState } = useController({ control, name: "stars" });
  return (
    <form noValidate onSubmit={handleSubmit(onSend)}>
      <div className={fieldState.error ? "sai" : undefined} style={{ margin: "12px 0" }}>
        {/* biome-ignore lint/a11y/useSemanticElements: giữ thẻ của bản mẫu */}
        <div className="chonsao" role="group" aria-label="Số sao">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              ref={star === 1 ? field.ref : undefined}
              type="button"
              className={star <= (field.value ?? 0) ? "co" : undefined}
              aria-label={`${star} sao`}
              aria-pressed={star === field.value}
              onClick={() => field.onChange(star)}
            >
              ★
            </button>
          ))}
        </div>
        {fieldState.error && (
          <p className="loi" role="alert">
            {fieldState.error.message}
          </p>
        )}
      </div>
      <label className="o">
        <span>Nhận xét, nếu muốn</span>
        <textarea maxLength={500} style={{ minHeight: 84 }} {...register("text")} />
      </label>
      <Button type="submit">Gửi đánh giá</Button>
    </form>
  );
}
