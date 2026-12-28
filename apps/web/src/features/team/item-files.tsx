"use client";

import type { ItemFormValues } from "@piochio/contracts";
import { useFormContext, useWatch } from "react-hook-form";
import { Art } from "@/art/art";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { Choices, FileBox, Row } from "./form-bits";
import { uploadFile } from "./item-api";

export type Attached = { imageIds: string[]; file: { id: string; name: string } | null };

const YES_NO = { "1": "Có", "0": "Không" };

/** Hai phần "File và ảnh", "AI và bản quyền". File tải lên ngay khi chọn. */
export function ItemFiles({
  attached,
  onChange,
}: {
  attached: Attached;
  onChange: (next: Attached | ((current: Attached) => Attached)) => void;
}) {
  const { register, control } = useFormContext<ItemFormValues>();
  const type = useWatch({ control, name: "type" });
  const material = type === "material";

  const addImages = async (picked: File[]) => {
    for (const file of picked.slice(0, 5 - attached.imageIds.length)) {
      const sent = await uploadFile(file, "image");
      if (!sent.ok) showToast(`${file.name}: ${sent.message}`);
      else onChange((now) => ({ ...now, imageIds: [...now.imageIds, sent.value.id].slice(0, 5) }));
    }
  };
  const setFile = async ([file]: File[]) => {
    if (!file) return;
    const sent = await uploadFile(file, material ? "document" : "app_html");
    if (!sent.ok) return showToast(sent.message);
    onChange((now) => ({ ...now, file: sent.value }));
  };

  return (
    <>
      <section className="phanf">
        <h2>File và ảnh</h2>
        <FileBox
          title="Ảnh minh họa"
          note="Từ 1 đến 5 ảnh JPG, PNG hoặc WebP, mỗi ảnh tối đa 2 MB"
          action="Chọn ảnh"
          name="image"
          accept="image/jpeg,image/png,image/webp"
          onPick={addImages}
        >
          {attached.imageIds.length > 0 && (
            <div className="hang" style={{ justifyContent: "center", marginBottom: 12 }}>
              {attached.imageIds.map((id, index) => (
                <div key={id} style={{ width: 120 }}>
                  <div style={{ borderRadius: 10, overflow: "hidden", aspectRatio: "16/10" }}>
                    <Art name={`/api/files/${id}`} alt={`Ảnh ${index + 1}`} />
                  </div>
                  <Button
                    variant="text"
                    aria-label={`Bỏ ảnh ${index + 1}`}
                    onClick={() =>
                      onChange((now) => ({
                        ...now,
                        imageIds: now.imageIds.filter((one) => one !== id),
                      }))
                    }
                  >
                    Bỏ
                  </Button>
                </div>
              ))}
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
            name="launch"
            accept={material ? ".docx,.pptx,.pdf" : ".html,.htm"}
            onPick={setFile}
          >
            {attached.file && (
              <p style={{ marginBottom: 12 }}>
                Đang dùng: <b>{attached.file.name}</b>{" "}
                <Button variant="text" onClick={() => onChange((now) => ({ ...now, file: null }))}>
                  Bỏ file
                </Button>
              </p>
            )}
          </FileBox>
        </div>
        <div hidden={material}>
          <Row label="Hoặc link ứng dụng" name="link">
            {(id) => <input id={id} type="url" placeholder="https://" {...register("link")} />}
          </Row>
        </div>
        <Row
          name="guide"
          label="Bài hoặc video hướng dẫn"
          hint="Chưa có thì đăng trước, bổ sung sau."
        >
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
          name="ai"
          options={YES_NO}
          field={register("ai")}
          hint="Chữ, ảnh, câu hỏi do AI làm sẵn. Mục sẽ hiện nhãn AI."
        />
        <div hidden={material}>
          <Choices
            label="Có gọi AI khi dùng không?"
            name="callsAi"
            options={YES_NO}
            field={register("callsAi")}
            hint="Chọn Có thì phải nối qua máy chủ Piochio."
          />
        </div>
        <Row label="Tác giả hiển thị" name="author">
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
