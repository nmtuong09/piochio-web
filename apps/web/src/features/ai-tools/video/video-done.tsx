"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { videoEditSchema } from "@piochio/contracts";
import { useForm } from "react-hook-form";
import { Icon } from "@/art/icon";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { showToast } from "@/ui/toast";
import { SceneArt } from "./video-art";

const download = () => showToast("Bản thật sẽ tải file về máy ở bước này");

export function VideoDone({
  title,
  length,
  onEdit,
  onNew,
}: {
  title: string;
  length: string;
  onEdit: () => void;
  onNew: () => void;
}) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(videoEditSchema),
    defaultValues: { t: "" },
  });
  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>Phim đã xong</h1>
        <p className="phu" style={{ margin: "8px 0 18px" }}>
          {title}, {length}
        </p>
        <button
          type="button"
          className="manphim"
          aria-label="Giọt nước rơi xuống đỉnh núi. Xem phim"
          onClick={() => showToast("Bản thật sẽ phát phim ở đây")}
        >
          <SceneArt index={0} />
          <i>
            <Icon name="phat" />
          </i>
          <span>Giọt nước rơi xuống đỉnh núi.</span>
        </button>
        <form noValidate onSubmit={handleSubmit(onEdit)} style={{ marginTop: 24 }}>
          <Field label="Muốn sửa gì thì nhắn AI" error={formState.errors.t?.message}>
            {(aria) => (
              <textarea
                {...aria}
                style={{ minHeight: 90 }}
                placeholder="Đổi sang giọng nữ, đọc chậm hơn ở cảnh cuối"
                {...register("t")}
              />
            )}
          </Field>
          <Button type="submit">Gửi yêu cầu sửa</Button>
        </form>
      </div>
      <div>
        <div className="luot">
          <Button size="large" wide onClick={download}>
            <Icon name="tai" />
            Tải phim
          </Button>
          <Button variant="outline" wide onClick={download} style={{ marginTop: 12 }}>
            Tải phụ đề
          </Button>
          <p className="phu nho" style={{ margin: "14px 0 0" }}>
            Phim có AI hỗ trợ. Thầy cô xem lại lời đọc và kiến thức trước khi chiếu.
          </p>
          <Button variant="text" onClick={onNew}>
            Làm phim khác
          </Button>
        </div>
      </div>
    </div>
  );
}
