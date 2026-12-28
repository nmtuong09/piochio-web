"use client";

import type { LessonValues } from "@piochio/contracts";
import type { UseFormReturn } from "react-hook-form";
import { Field, Select, TextField } from "@/ui/field";
import { ChoiceGroup } from "../choice-group";
import { PRIVACY_HINT, SubjectOptions, TOOL_GRADES } from "../subject-options";

const BOOKS = ["Kết nối tri thức với cuộc sống", "Chân trời sáng tạo", "Cánh Diều"];

export function LessonFields({ form }: { form: UseFormReturn<LessonValues> }) {
  const { register, formState } = form;
  const errors = formState.errors;
  return (
    <>
      <div className="haicot">
        <Select label="Môn" error={errors.mon?.message} {...register("mon")}>
          <SubjectOptions />
        </Select>
        <ChoiceGroup
          label="Lớp"
          options={TOOL_GRADES}
          field={register("lop")}
          error={errors.lop?.message}
        />
      </div>
      <div className="haicot">
        <Select label="Bộ sách" error={errors.sach?.message} {...register("sach")}>
          <option value="">Chọn bộ sách</option>
          {BOOKS.map((book) => (
            <option key={book}>{book}</option>
          ))}
        </Select>
        <TextField
          label="Số tiết"
          type="number"
          min={1}
          max={10}
          error={errors.tiet?.message}
          {...register("tiet")}
        />
      </div>
      <TextField
        label="Tên bài"
        maxLength={200}
        placeholder="Hằng đẳng thức đáng nhớ"
        error={errors.ten?.message}
        {...register("ten")}
      />
      <Field
        label="Nội dung bài hoặc yêu cầu riêng, nếu có"
        hint={PRIVACY_HINT}
        error={errors.nd?.message}
      >
        {(aria) => <textarea {...aria} maxLength={10000} {...register("nd")} />}
      </Field>
    </>
  );
}
