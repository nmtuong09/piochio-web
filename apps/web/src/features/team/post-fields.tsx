"use client";

import { POST_CATEGORIES, type PostFormValues } from "@piochio/contracts";
import { useController, useFormContext } from "react-hook-form";
import { BodyEditor } from "./body-editor";
import { Choices, FileBox, Row } from "./form-bits";
import { useTeam } from "./store";

const YES_NO = { "1": "Có", "0": "Không" };

/** `version` đổi thì dựng lại trình soạn với nội dung mới. */
export function PostFields({ version }: { version: number }) {
  const { register, control } = useFormContext<PostFormValues>();
  const body = useController({ control, name: "body" });
  const items = useTeam().items.filter((item) => item.status !== "hidden");
  return (
    <section className="phanf">
      <Row label="Tiêu đề" name="title">
        {(id) => <input id={id} type="text" maxLength={100} {...register("title")} />}
      </Row>
      <Row label="Mô tả ngắn" name="summary">
        {(id) => <input id={id} type="text" maxLength={160} {...register("summary")} />}
      </Row>
      <Choices label="Chuyên mục" options={POST_CATEGORIES} field={register("category")} />
      <Row
        label="Gắn mục của chợ"
        name="item"
        hint="Bài Hướng dẫn sử dụng phải gắn ít nhất một mục. Mục còn Nháp thì nút mở tự hiện khi mục được đăng."
      >
        {(id) => (
          <select id={id} {...register("item")}>
            <option value="">Chưa gắn</option>
            {items.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.values.title || "Chưa đặt tên"}
                {item.status === "draft" ? " (Nháp)" : ""}
              </option>
            ))}
          </select>
        )}
      </Row>
      <FileBox
        title="Ảnh đại diện"
        note="Tối đa 2 MB. Không có thì dùng ảnh mặc định"
        action="Chọn ảnh"
      />
      <BodyEditor key={version} content={body.field.value} onChange={body.field.onChange} />
      <Choices label="Có nội dung do AI viết không?" options={YES_NO} field={register("ai")} />
    </section>
  );
}
