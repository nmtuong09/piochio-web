"use client";

import { DOCUMENT_LIMIT, type DocumentTool } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/mock";
import { Button, LinkButton } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { showToast } from "@/ui/toast";

export type DocumentRow = {
  id: string;
  tool: DocumentTool;
  title: string;
  /** Ngày sửa gần nhất, dạng 2026-12-29 theo giờ Việt Nam. */
  updated: string;
};

const KIND = {
  lesson: { name: "Giáo án", path: "/cho/ke-hoach-bai-day-thcs/mo" },
  exam: { name: "Đề", path: "/cho/soan-de/mo" },
  preschool: { name: "Hoạt động mầm non", path: "/soan-mam-non" },
};

async function send(method: string, path: string) {
  try {
    const response = await fetch(path, { method });
    return response.ok ? undefined : ((await response.json()).message as string);
  } catch {
    return "Chưa làm được. Thầy cô kiểm tra mạng rồi thử lại.";
  }
}

export function MyDocuments({ rows }: { rows: DocumentRow[] }) {
  const router = useRouter();
  const [removing, setRemoving] = useState<DocumentRow>();
  const [busy, setBusy] = useState(false);
  const act = async (method: string, path: string, done: string) => {
    setBusy(true);
    const problem = await send(method, path);
    setBusy(false);
    setRemoving(undefined);
    showToast(problem ?? done);
    router.refresh();
  };
  return (
    <>
      <div className="hang">
        <LinkButton href={KIND.lesson.path}>Soạn giáo án</LinkButton>
        <LinkButton href={KIND.exam.path} variant="outline">
          Soạn đề
        </LinkButton>
        <LinkButton href={KIND.preschool.path} variant="outline">
          Soạn hoạt động mầm non
        </LinkButton>
      </div>
      {rows.length === 0 ? (
        <p className="phu" style={{ marginTop: 22 }}>
          Chưa có bài nào. Soạn xong, bấm "Lưu vào Bài của tôi" thì bài nằm ở đây.
        </p>
      ) : (
        <>
          <p className="phu nho" style={{ margin: "22px 0 10px" }}>
            {rows.length} trên {DOCUMENT_LIMIT} bài.
          </p>
          <ul className="viec">
            {rows.map((row) => (
              <li key={row.id}>
                <div className="hang giua">
                  <b style={{ overflowWrap: "anywhere" }}>{row.title}</b>
                  <span className="phu nho">
                    {KIND[row.tool].name}, sửa {formatDate(row.updated)}
                  </span>
                </div>
                <div className="hang" style={{ marginTop: 10 }}>
                  <LinkButton href={`${KIND[row.tool].path}?bai=${row.id}`}>Mở</LinkButton>
                  <Button
                    variant="outline"
                    disabled={busy}
                    aria-label={`Nhân bản ${row.title}`}
                    onClick={() => act("POST", `/api/documents/${row.id}/copy`, "Đã nhân bản")}
                  >
                    Nhân bản
                  </Button>
                  <Button
                    variant="text"
                    aria-label={`Xóa ${row.title}`}
                    onClick={() => setRemoving(row)}
                  >
                    Xóa
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <Dialog
        open={removing !== undefined}
        onClose={() => setRemoving(undefined)}
        title="Xóa bài này?"
      >
        <p style={{ overflowWrap: "anywhere" }}>"{removing?.title}" sẽ mất hẳn.</p>
        <div className="hang">
          <Button
            variant="danger"
            disabled={busy}
            onClick={() => removing && act("DELETE", `/api/documents/${removing.id}`, "Đã xóa bài")}
          >
            Xóa bài
          </Button>
          <Button variant="outline" onClick={() => setRemoving(undefined)}>
            Giữ lại
          </Button>
        </div>
      </Dialog>
    </>
  );
}
