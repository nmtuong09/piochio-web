/** Gọi API của nhóm từ trình duyệt. */
import type { Gap, ItemSave, PublishRequest } from "@piochio/contracts";

type Saved = { id: string; slug: string; version: number };
export type Outcome<T> = { ok: true; value: T } | { ok: false; message: string; gaps: Gap[] };

async function send<T>(path: string, init: RequestInit): Promise<Outcome<T>> {
  const response = await fetch(path, init).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (response?.ok) return { ok: true, value: body as T };
  return {
    ok: false,
    message: body?.message ?? "Chưa làm được. Kiểm tra mạng rồi thử lại.",
    gaps: body?.gaps ?? [],
  };
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body ?? {}),
});

export const createItem = (input: ItemSave) => send<Saved>("/api/team/items", json("POST", input));
export const updateItem = (id: string, input: ItemSave) =>
  send<Saved>(`/api/team/items/${id}`, json("PATCH", input));
export const publishSaved = (id: string, input: PublishRequest) =>
  send<Saved>(`/api/team/items/${id}/publish`, json("POST", input));
export const hideSaved = (id: string) => send<Saved>(`/api/team/items/${id}/hide`, json("POST"));

export function uploadFile(file: File, kind: "image" | "document" | "app_html") {
  const form = new FormData();
  form.set("kind", kind);
  form.set("file", file);
  return send<{ id: string; name: string }>("/api/team/files", { method: "POST", body: form });
}
