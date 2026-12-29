"use client";

import type { ExamValues } from "@piochio/contracts";
import type { UseFormReturn } from "react-hook-form";
import { Field, Select, TextField } from "@/ui/field";
import { ChoiceGroup } from "../choice-group";
import { type SourceMaterial, SourcePicker } from "../source-picker";
import { PRIVACY_HINT, SubjectOptions, TOOL_GRADES } from "../subject-options";
import { EXAM_LEVELS, EXAM_TYPES } from "./exam-def";

export function ExamFields({
  form,
  materials,
}: {
  form: UseFormReturn<ExamValues>;
  materials: SourceMaterial[];
}) {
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
      <ChoiceGroup label="Loại đề" options={EXAM_TYPES} field={register("loai")} />
      <TextField
        label="Phạm vi kiến thức"
        maxLength={200}
        placeholder="Chương 1, ba hằng đẳng thức đầu"
        error={errors.pv?.message}
        {...register("pv")}
      />
      <div className="haicot">
        <TextField
          label="Số câu trắc nghiệm"
          type="number"
          min={0}
          max={40}
          error={errors.tn?.message}
          {...register("tn")}
        />
        <TextField
          label="Số câu tự luận"
          type="number"
          min={0}
          max={10}
          error={errors.tl?.message}
          {...register("tl")}
        />
      </div>
      <ChoiceGroup label="Độ khó" options={EXAM_LEVELS} field={register("muc")} />
      <SourcePicker
        materials={materials}
        value={form.watch("nguon") ?? []}
        onChange={(list) =>
          form.setValue("nguon", list, { shouldDirty: true, shouldValidate: true })
        }
        error={errors.nguon?.message}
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
