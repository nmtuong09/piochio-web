"use client";

import type { VideoValues } from "@piochio/contracts";
import type { UseFormReturn } from "react-hook-form";
import { videoStyles } from "@/mock/ai-results";
import { Button } from "@/ui/button";
import { Checkbox, Field, Select, TextField } from "@/ui/field";
import { StyleArt } from "./video-art";

const LENGTHS = ["30 giây", "45 giây", "1 phút", "2 phút"];
const FRAMES = ["Ngang, để chiếu lớp", "Dọc, để gửi điện thoại"];
const VOICES = ["Giọng nữ", "Giọng nam", "Tôi tự thu", "Không có lời"];
const options = (list: string[]) => list.map((text) => <option key={text}>{text}</option>);

export function VideoForm({
  form,
  onSubmit,
}: {
  form: UseFormReturn<VideoValues>;
  onSubmit: (values: VideoValues) => void;
}) {
  const { register, formState } = form;
  const errors = formState.errors;
  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <TextField
        label="Tên phim"
        maxLength={80}
        placeholder="Vòng đi của giọt nước"
        error={errors.ten?.message}
        {...register("ten")}
      />
      <Field
        label="Phim nói về điều gì?"
        hint="Đừng nhập tên hay thông tin học sinh. Nội dung sẽ gửi cho hãng AI."
        error={errors.nd?.message}
      >
        {(aria) => (
          <textarea
            {...aria}
            maxLength={3000}
            placeholder="Viết như kể cho bạn nghe: câu chuyện, ý chính, tên riêng và con số cần có."
            {...register("nd")}
          />
        )}
      </Field>
      <fieldset className={errors.kieu ? "o sai" : "o"} style={{ border: 0 }}>
        <legend className="nhan">Kiểu hình</legend>
        <div className="kieu">
          {videoStyles.map(([code, name, use]) => (
            <label key={code}>
              <input type="radio" value={code} {...register("kieu")} />
              <StyleArt code={code} />
              <b>{name}</b>
              <small>{use}</small>
            </label>
          ))}
        </div>
        {errors.kieu && <p className="loi">{errors.kieu.message}</p>}
      </fieldset>
      <div className="bacot">
        <Select label="Khung hình" {...register("khung")}>
          {options(FRAMES)}
        </Select>
        <Select label="Thời lượng" {...register("dai")}>
          {options(LENGTHS)}
        </Select>
        <Select label="Lời đọc" {...register("giong")}>
          {options(VOICES)}
        </Select>
      </div>
      <Checkbox {...register("duyet")}>Cho tôi xem phân cảnh trước khi làm tiếp</Checkbox>
      <div className="hang">
        <Button type="submit" size="large">
          Làm phim
        </Button>
      </div>
    </form>
  );
}
