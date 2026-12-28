"use client";

import { POST_CATEGORIES, type PostFormValues } from "@piochio/contracts";
import { use } from "react";
import { useController, useFormContext } from "react-hook-form";
import { Art } from "@/art/art";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { BodyEditor } from "./body-editor";
import { Choices, FileBox, GapsContext, Row } from "./form-bits";
import { uploadFile } from "./item-api";

const YES_NO = { "1": "Có", "0": "Không" };

export type Attachable = { id: string; title: string; status: string };

const nameOf = (item: Attachable) =>
  `${item.title || "Chưa đặt tên"}${{ draft: " (Nháp)", hidden: " (Đã ẩn)" }[item.status] ?? ""}`;

/** `version` đổi thì dựng lại trình soạn với nội dung mới. */
export function PostFields({
  version,
  items,
  coverId,
  onCover,
}: {
  version: number;
  items: Attachable[];
  coverId: string | null;
  onCover: (id: string | null) => void;
}) {
  const { register, control } = useFormContext<PostFormValues>();
  const body = useController({ control, name: "body" });
  const attached = useController({ control, name: "items" });
  const chosen = attached.field.value;
  const gaps = use(GapsContext);
  const setCover = async ([file]: File[]) => {
    if (!file) return;
    const sent = await uploadFile(file, "image");
    if (!sent.ok) return showToast(sent.message);
    onCover(sent.value.id);
  };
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
          <>
            <select
              id={id}
              value=""
              onChange={(event) => {
                const picked = event.target.value;
                if (picked) attached.field.onChange([...chosen, picked]);
              }}
            >
              <option value="">{chosen.length ? "Gắn thêm mục" : "Chưa gắn"}</option>
              {items
                .filter((item) => item.status !== "hidden" && !chosen.includes(item.id))
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {nameOf(item)}
                  </option>
                ))}
            </select>
            {chosen.length > 0 && (
              <ul className="bl" style={{ padding: 0 }}>
                {chosen.map((itemId) => {
                  const item = items.find((one) => one.id === itemId);
                  const name = item ? nameOf(item) : "Mục không còn";
                  return (
                    <li key={itemId} className="hang giua">
                      <span>{name}</span>
                      <Button
                        variant="text"
                        aria-label={`Bỏ ${name}`}
                        onClick={() =>
                          attached.field.onChange(chosen.filter((one) => one !== itemId))
                        }
                      >
                        Bỏ
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </Row>
      <FileBox
        title="Ảnh đại diện"
        note="Tối đa 2 MB. Không có thì dùng ảnh mặc định"
        action="Chọn ảnh"
        name="cover"
        accept="image/jpeg,image/png,image/webp"
        onPick={setCover}
      >
        {coverId && (
          <div style={{ width: 200, margin: "0 auto 12px" }}>
            <div style={{ borderRadius: 10, overflow: "hidden", aspectRatio: "16/10" }}>
              <Art name={`/api/files/${coverId}`} alt="Ảnh đại diện" />
            </div>
            <Button variant="text" onClick={() => onCover(null)}>
              Bỏ ảnh đại diện
            </Button>
          </div>
        )}
      </FileBox>
      <BodyEditor
        key={version}
        content={body.field.value}
        onChange={body.field.onChange}
        missing={gaps.some((gap) => gap.field === "body")}
      />
      <Choices
        label="Có nội dung do AI viết không?"
        name="ai"
        options={YES_NO}
        field={register("ai")}
      />
    </section>
  );
}
