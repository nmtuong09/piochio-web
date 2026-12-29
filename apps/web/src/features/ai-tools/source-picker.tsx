"use client";

import { SOURCE_CHARS, SOURCE_COUNT, type Source } from "@piochio/contracts";
import { useRef, useState } from "react";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";
import { DOCX_MIME, READABLE, readText } from "./read-text";

export type SourceMaterial = { id: string; title: string; mime: string };

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SHOWN = 8;
const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** Tên tệp kèm đuôi, để biết có đọc được chữ không. */
const extensionOf = (mime: string) =>
  mime === DOCX_MIME ? ".docx" : mime.startsWith("text/") ? ".txt" : "";

/** Đính kèm tệp từ máy, hoặc chọn mục trong Học liệu, làm tài liệu nguồn cho AI. */
export function SourcePicker({
  materials,
  value,
  onChange,
  error,
}: {
  materials: SourceMaterial[];
  value: Source[];
  onChange: (list: Source[]) => void;
  error?: string | undefined;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const full = value.length >= SOURCE_COUNT;
  const found = materials.filter((one) => fold(one.title).includes(fold(query.trim())));

  /** Cắt cho vừa phần chữ còn lại rồi thêm vào danh sách. */
  const add = (ten: string, chu: string, message = "") => {
    const left = SOURCE_CHARS - value.reduce((sum, one) => sum + one.chu.length, 0);
    onChange([...value, { ten: ten.slice(0, 200), chu: chu.slice(0, left) }]);
    setNote(chu.length > left ? "Tài liệu dài, chỉ lấy phần đầu cho vừa." : message);
  };

  const attach = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) return setNote("File lớn hơn 5 MB. Chọn file nhỏ hơn.");
    const text = await readText(file.name, file);
    if (text === null) return setNote("Không đọc được chữ. Chỉ nhận file Word (.docx) hoặc .txt.");
    add(file.name, text);
  };

  const pick = async (material: SourceMaterial) => {
    setOpen(false);
    setQuery("");
    const extension = extensionOf(material.mime);
    if (!extension)
      return add(
        material.title,
        "",
        "Mục này không phải file Word hay .txt, hiện chỉ gửi được tên.",
      );
    const response = await fetch(`/api/items/${material.id}/download`).catch(() => null);
    const text = response?.ok
      ? await readText(`tai-lieu${extension}`, await response.blob())
      : null;
    if (text === null) return setNote("Không tải được mục này. Thử lại sau.");
    add(material.title, text);
  };

  return (
    <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
      <legend className="nhan">Tài liệu nguồn, nếu có</legend>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={full} onClick={() => input.current?.click()}>
          Đính kèm file
        </Button>
        <Button
          variant="outline"
          disabled={full}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Chọn từ Học liệu
        </Button>
        <input
          ref={input}
          type="file"
          accept={READABLE}
          hidden
          aria-label="File tài liệu nguồn"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void attach(file);
          }}
        />
      </div>
      <small>
        Tối đa {SOURCE_COUNT} tài liệu. Đọc được chữ trong file Word (.docx) và .txt. File PDF trong
        Học liệu, như sách giáo khoa, hiện mới gửi được tên. Đừng đính kèm file có tên hay điểm của
        học sinh.
      </small>
      {open && !full && (
        <div className="grid gap-2">
          <Field label="Tìm trong Học liệu">
            {(aria) => (
              <input
                {...aria}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
          </Field>
          {found.length === 0 && <p>Không có mục nào khớp.</p>}
          <ul className="grid gap-1">
            {found.slice(0, SHOWN).map((one) => (
              <li key={one.id}>
                <Button variant="outline" wide onClick={() => void pick(one)}>
                  {one.title}
                </Button>
              </li>
            ))}
          </ul>
          {found.length > SHOWN && <small>Còn {found.length - SHOWN} mục. Gõ thêm để lọc.</small>}
        </div>
      )}
      {value.length > 0 && (
        <ul className="grid gap-1">
          {value.map((one, i) => (
            <li key={`${one.ten}-${one.chu.length}`} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 break-words">
                {one.ten}
                {one.chu ? ` (${one.chu.length.toLocaleString("vi-VN")} ký tự)` : " (chỉ tên)"}
              </span>
              <Button
                variant="outline"
                aria-label={`Bỏ ${one.ten}`}
                onClick={() => onChange(value.filter((_, at) => at !== i))}
              >
                Bỏ
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite">{note}</p>
      {error && <p className="loi">{error}</p>}
    </fieldset>
  );
}
