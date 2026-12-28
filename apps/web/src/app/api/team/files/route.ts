import { saveUpload } from "@piochio/adapters";
import { UPLOAD_LIMITS, type UploadKind } from "@piochio/core";
import { server } from "@/server/context";
import { defineRoute } from "@/server/route";

const MB = 1024 * 1024;
const WRONG: Record<UploadKind, string> = {
  image: "Ảnh phải là JPG, PNG hoặc WebP.",
  document: "Học liệu phải là Word, PowerPoint hoặc PDF, không có macro.",
  app_html: "Ứng dụng phải là một file HTML.",
};

const refuse = (message: string) => Response.json({ code: "INVALID", message }, { status: 422 });
const isKind = (value: unknown): value is UploadKind =>
  typeof value === "string" && Object.hasOwn(UPLOAD_LIMITS, value);

/** Tải một file lên. Loại file xét bằng nội dung, không tin tên hay kiểu trình duyệt gửi. */
export const POST = defineRoute({
  path: "/api/team/files",
  actor: "member",
  rateLimit: { key: "team-file", max: 30, total: 100, windowSeconds: 60 },
  handler: async ({ request }) => {
    // Chặn sớm thân quá lớn, trước khi đọc vào bộ nhớ.
    if (Number(request.headers.get("content-length")) > 21 * MB) {
      return refuse("File quá lớn, tối đa 20 MB.");
    }
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const kind = form?.get("kind");
    if (!(file instanceof File) || !isKind(kind)) return refuse("Chưa chọn được file.");
    const { db, files } = server();
    const saved = await saveUpload(db, files, {
      bytes: new Uint8Array(await file.arrayBuffer()),
      name: file.name,
      kind,
    });
    if (!("error" in saved)) return { ok: true, value: saved };
    return refuse(
      saved.error === "TOO_BIG"
        ? `File quá lớn, tối đa ${UPLOAD_LIMITS[kind] / MB} MB.`
        : WRONG[kind],
    );
  },
});
