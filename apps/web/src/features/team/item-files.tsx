"use client";

import type { ItemFormValues } from "@piochio/contracts";
import { useFormContext, useWatch } from "react-hook-form";
import { Art } from "@/art/art";
import { Choices, FileBox, Row } from "./form-bits";

const YES_NO = { "1": "Có", "0": "Không" };

/** Hai phần "File và ảnh", "AI và bản quyền". */
export function ItemFiles({ art }: { art?: string }) {
  const { register, control } = useFormContext<ItemFormValues>();
  const type = useWatch({ control, name: "type" });
  const material = type === "material";
  return (
    <>
      <section className="phanf">
        <h2>File và ảnh</h2>
        <FileBox
          title="Ảnh minh họa"
          note="Từ 1 đến 5 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 2 MB"
          action="Chọn ảnh"
        >
          {art && (
            <div
              style={{ width: 180, margin: "0 auto 12px", borderRadius: 10, overflow: "hidden" }}
            >
              <Art name={art} />
            </div>
          )}
        </FileBox>
        <div hidden={type === "livestream"}>
          <FileBox
            title={material ? "File học liệu" : "File ứng dụng"}
            note={
              material
                ? "Word, PowerPoint hoặc PDF, tối đa 20 MB"
                : "Một file HTML, tối đa 20 MB. Mọi thứ gói trong file, không nạp gì từ mạng"
            }
            action="Chọn file"
          />
        </div>
        <div hidden={material}>
          <Row label="Hoặc link ứng dụng">
            {(id) => <input id={id} type="url" placeholder="https://" {...register("link")} />}
          </Row>
        </div>
        <Row label="Bài hoặc video hướng dẫn" hint="Chưa có thì đăng trước, bổ sung sau.">
          {(id) => (
            <input
              id={id}
              type="url"
              placeholder="Link bài blog hoặc YouTube"
              {...register("guide")}
            />
          )}
        </Row>
      </section>
      <section className="phanf">
        <h2>AI và bản quyền</h2>
        <Choices
          label="Có nội dung do AI tạo không?"
          options={YES_NO}
          field={register("ai")}
          hint="Chữ, ảnh, câu hỏi do AI làm sẵn. Mục sẽ hiện nhãn AI."
        />
        <div hidden={material}>
          <Choices
            label="Có gọi AI khi dùng không?"
            options={YES_NO}
            field={register("callsAi")}
            hint="Chọn Có thì phải nối qua máy chủ Piochio."
          />
        </div>
        <Row label="Tác giả hiển thị">
          {(id) => <input id={id} type="text" {...register("author")} />}
        </Row>
        <Row label="Nguồn và giấy phép, nếu dùng mã hoặc ảnh của người khác">
          {(id) => (
            <input id={id} type="text" placeholder="MIT, tên tác giả gốc" {...register("source")} />
          )}
        </Row>
      </section>
    </>
  );
}
