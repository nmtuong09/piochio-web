"use client";

import { AREAS, GRADES, type ItemFormValues, PURPOSES, SUBJECTS } from "@piochio/contracts";
import { useFormContext, useWatch } from "react-hook-form";
import { Choices, Row } from "./form-bits";
import { TYPE_NAMES } from "./kind-name";

const GROUPS = { "0": "Trò chơi", "1": "Công cụ AI: thí nghiệm", "2": "Công cụ AI: nhập yêu cầu" };

/** `fixedType`: đang ở biểu mẫu học liệu, không cho đổi loại. */
export function ItemInfo({ fixedType }: { fixedType: boolean }) {
  const { register, control } = useFormContext<ItemFormValues>();
  const [type, group, grades] = useWatch({ control, name: ["type", "group", "grades"] });
  const preschool = grades.includes("mam-non");
  const otherGrade = grades.length === 0 || grades.some((grade) => grade !== "mam-non");
  return (
    <section className="phanf">
      <h2>Thông tin</h2>
      <div hidden={fixedType}>
        <Choices label="Loại" options={TYPE_NAMES} field={register("type")} />
      </div>
      <div hidden={type !== "app"}>
        <Choices
          label="Nhóm trên chợ"
          options={GROUPS}
          field={register("group")}
          hint="Thí nghiệm: học sinh đổi số liệu và thấy kết quả, không cần đăng nhập. Nhập yêu cầu: thầy cô nói mình cần gì rồi nhận về sản phẩm, tính lượt AI."
        />
      </div>
      <div hidden={type !== "app" || group !== "1"}>
        <Row
          label="Các thí nghiệm"
          name="experiments"
          hint="Mỗi dòng một thí nghiệm: tên | môn | câu hỏi mở đầu."
        >
          {(id) => <textarea id={id} {...register("experiments")} />}
        </Row>
      </div>
      <Row label="Tên" name="title" hint="Tối đa 80 ký tự, không trùng mục đã có.">
        {(id) => <input id={id} type="text" maxLength={80} {...register("title")} />}
      </Row>
      <Row
        label="Mô tả ngắn"
        name="summary"
        hint="Hiện trên thẻ và khi chia sẻ link. Tối đa 160 ký tự."
      >
        {(id) => <input id={id} type="text" maxLength={160} {...register("summary")} />}
      </Row>
      <Row label="Mô tả đầy đủ">
        {(id) => <textarea id={id} maxLength={2000} {...register("description")} />}
      </Row>
      <div hidden={type === "livestream"}>
        <Choices
          label="Cấp học"
          name="grades"
          options={GRADES}
          multiple
          field={register("grades")}
        />
        <div hidden={!otherGrade}>
          <Choices
            label="Môn"
            name="subjects"
            options={SUBJECTS}
            multiple
            field={register("subjects")}
          />
        </div>
        <div hidden={!preschool}>
          <Choices
            label="Lĩnh vực phát triển"
            name="areas"
            options={AREAS}
            multiple
            field={register("areas")}
          />
        </div>
        <Choices
          label="Dùng để"
          name="purposes"
          options={PURPOSES}
          multiple
          field={register("purposes")}
        />
      </div>
    </section>
  );
}
