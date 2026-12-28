/** Gọi API của nhóm từ trình duyệt. */
import type { Gap, ItemSave, PostSave, PublishRequest } from "@piochio/contracts";

type Saved = { id: string; slug: string; version: number };
export type Outcome<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      message: string;
      gaps: Gap[];
      /** Lỗi mạng hoặc máy chủ: gửi lại y như cũ có thể được. */
      retry: boolean;
    };

async function send<T>(path: string, init: RequestInit): Promise<Outcome<T>> {
  const response = await fetch(path, init).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (response?.ok) return { ok: true, value: body as T };
  return {
    ok: false,
    message: body?.message ?? "Chưa làm được. Kiểm tra mạng rồi thử lại.",
    gaps: body?.gaps ?? [],
    retry: !response || response.status >= 500 || response.status === 429,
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

export const createPost = (input: PostSave) => send<Saved>("/api/team/posts", json("POST", input));
export const updatePost = (id: string, input: PostSave) =>
  send<Saved>(`/api/team/posts/${id}`, json("PATCH", input));
export const publishSavedPost = (id: string, input: PublishRequest) =>
  send<Saved>(`/api/team/posts/${id}/publish`, json("POST", input));
export const hideSavedPost = (id: string) =>
  send<Saved>(`/api/team/posts/${id}/hide`, json("POST"));
export const seeNeed = (id: string) => send<object>(`/api/team/needs/${id}/seen`, json("POST"));
