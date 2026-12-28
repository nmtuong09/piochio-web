"use client";

import type { Gap, PublishStatus, SaveIntent } from "@piochio/contracts";
import Link from "next/link";
import { type RefObject, use, useEffect, useRef } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/ui/button";
import { GapsContext, Row } from "./form-bits";

function jumpTo(form: HTMLFormElement | null, gap: Gap) {
  const field = form?.querySelector(`[data-field="${gap.field}"]`);
  field?.scrollIntoView({ block: "center" });
  field
    ?.querySelector<HTMLElement>("input, select, textarea, [contenteditable]")
    ?.focus({ preventScroll: true });
}

/** Phần "Đăng" chung cho mục và bài: xác nhận quyền, người xem lại, chỗ còn thiếu, các nút. */
export function PublishSection({
  form,
  status,
  rights,
  reviewer,
  preview,
  intent,
  onHide,
  reviewers,
  busy,
}: {
  form: RefObject<HTMLFormElement | null>;
  status: PublishStatus;
  rights: UseFormRegisterReturn;
  reviewer: UseFormRegisterReturn;
  /** Đường dẫn xem trước; bản mới chưa có. */
  preview?: string;
  /** Nút vừa bấm, để câu báo thiếu nói đúng việc. */
  intent: SaveIntent;
  onHide: () => void;
  reviewers: { value: string; label: string }[];
  busy?: boolean;
}) {
  const gaps = use(GapsContext);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (gaps.length) box.current?.scrollIntoView({ block: "center" });
  }, [gaps]);
  const published = status === "published";
  const missingRights = gaps.some((gap) => gap.field === "rights");
  return (
    <section className="phanf">
      <h2>Đăng</h2>
      <label className={missingRights ? "tich sai" : "tich"} data-field="rights">
        <input type="checkbox" {...rights} />
        <span>
          Tôi xác nhận nhóm có quyền dùng mọi chữ, ảnh, file ở đây. Không dùng trang sách giáo khoa,
          tài liệu của trường, hay tên và hình của sản phẩm khác.
        </span>
      </label>
      <div style={{ marginTop: 12 }}>
        <Row
          label="Người đã xem lại"
          name="reviewer"
          hint="Nhờ một thành viên khác xem bản nháp trước. Người này sẽ nhận email báo."
        >
          {(id) => (
            <select id={id} {...reviewer}>
              <option value="">Chọn một thành viên</option>
              {reviewers.map((member) => (
                <option key={member.value} value={member.value}>
                  {member.label}
                </option>
              ))}
            </select>
          )}
        </Row>
      </div>
      {gaps.length > 0 && (
        <div className="bao v" role="alert" ref={box}>
          <p className="dam">
            {intent === "draft" ? "Chưa lưu được, còn thiếu:" : "Chưa đăng được, còn thiếu:"}
          </p>
          <ul className="thieu">
            {gaps.map((gap) => (
              <li key={gap.label}>
                <Button variant="text" onClick={() => jumpTo(form.current, gap)}>
                  {gap.label}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="hang">
        <Button type="submit" size="large" name="intent" value="publish" disabled={busy}>
          {published ? "Lưu thay đổi" : status === "hidden" ? "Hiện lại" : "Đăng"}
        </Button>
        {!published && (
          <Button
            type="submit"
            variant="outline"
            size="large"
            name="intent"
            value="draft"
            disabled={busy}
          >
            Lưu nháp
          </Button>
        )}
        {preview && (
          <Link className="lien" href={preview}>
            Xem trước
          </Link>
        )}
        {published && (
          <Button variant="text" className="d" onClick={onHide}>
            Ẩn khỏi trang
          </Button>
        )}
      </div>
    </section>
  );
}
