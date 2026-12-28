/** Nạp dữ liệu mẫu. Xóa mục, bài, nhu cầu mẫu cũ rồi nạp lại. Không dùng cho bản chạy thật. */
import { createHash } from "node:crypto";
import { TERMS_VERSION } from "@piochio/contracts";
import { searchText } from "@piochio/core";
import { sql } from "drizzle-orm";
import type { Db, Tx } from "../db/client.ts";
import * as t from "../db/schema/index.ts";
import type { FileStore } from "../files/local-store.ts";
import { sampleDocx, samplePdf } from "./files.ts";

import { SAMPLE_MEMBERS, SAMPLE_PREFIX, SAMPLE_TEACHERS } from "./sample.ts";

export { SAMPLE_PREFIX, SAMPLE_TEACHERS };

const NEEDS = [
  { grade: "thcs", subject: "toan", content: "Cần trò chơi ôn hệ phương trình cho lớp 9." },
  { grade: "thcs", subject: "khtn", content: "Cần thí nghiệm mạch điện nối tiếp và song song." },
  { grade: "tieu-hoc", subject: "van", content: "Cần phiếu luyện chính tả lớp 2." },
  { grade: "mam-non", area: "ngon-ngu", content: "Cần tranh kể chuyện về các con vật." },
  { grade: "thpt", subject: "hoa", content: "Cần bài cân bằng phương trình dạng trò chơi." },
];

type ItemInsert = typeof t.items.$inferInsert;

export type SeedItem = Omit<ItemInsert, "id" | "searchText" | "fileId" | "guidePostId"> & {
  slug: string;
  title: string;
  /** Nội dung file HTML của ứng dụng, hoặc loại file học liệu cần sinh. */
  file?: { kind: "app_html"; html: Uint8Array } | { kind: "docx" | "pdf" };
  experiments?: {
    slug: string;
    name: string;
    subject: string;
    question: string;
    adjustable: string;
  }[];
};

export type SeedPost = {
  slug: string;
  title: string;
  category: "huong-dan" | "day-hoc-voi-ai" | "tin-piochio";
  summary: string;
  publishedAt: Date;
  hasAiContent: boolean;
  body: string[];
  items: string[];
};

/** Dòng bắt đầu bằng `*` là đề mục, `-` là danh sách cách nhau bởi `|`. */
function document(lines: string[]) {
  const text = (value: string) => ({ type: "text", text: value });
  const paragraph = (value: string) => ({ type: "paragraph", content: [text(value)] });
  return {
    type: "doc",
    content: lines.map((line) => {
      if (line.startsWith("*")) {
        return { type: "heading", attrs: { level: 2 }, content: [text(line.slice(1))] };
      }
      if (!line.startsWith("-")) return paragraph(line);
      return {
        type: "orderedList",
        content: line
          .slice(1)
          .split("|")
          .map((entry) => ({ type: "listItem", content: [paragraph(entry)] })),
      };
    }),
  };
}

const MIME = {
  app_html: ["text/html", "html"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
  pdf: ["application/pdf", "pdf"],
} as const;

async function addFile(tx: Tx, store: FileStore, item: SeedItem) {
  if (!item.file) return undefined;
  const bytes =
    item.file.kind === "app_html"
      ? item.file.html
      : item.file.kind === "docx"
        ? await sampleDocx(item.title)
        : samplePdf();
  const [mime, extension] = MIME[item.file.kind];
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const storageKey = `mau/${item.slug}-${sha256.slice(0, 12)}.${extension}`;
  await store.put(storageKey, bytes);
  const [row] = await tx
    .insert(t.files)
    .values({
      storageKey,
      kind: item.file.kind === "app_html" ? "app_html" : "document",
      originalName: `${item.slug}.${extension}`,
      mime,
      sizeBytes: bytes.byteLength,
      sha256,
    })
    .returning({ id: t.files.id });
  return row?.id;
}

export async function seedSample(
  db: Db,
  store: FileStore,
  data: { items: SeedItem[]; posts: SeedPost[] },
) {
  await db.transaction(async (tx) => {
    const real = await tx.execute(sql`
      select 1 from items where title <> '' and title not like ${`${SAMPLE_PREFIX}%`}
      union all select 1 from posts where title <> '' and title not like ${`${SAMPLE_PREFIX}%`}
      union all select 1 from members where email not like '%@example.com'
      union all select 1 from users where email not like '%@example.com'
      limit 1`);
    if (real.rows.length > 0) {
      throw new Error(
        "Database đã có mục, bài, thành viên hoặc tài khoản không phải mẫu. Không nạp đè.",
      );
    }
    // Phim của tài khoản mẫu giữ file, phải xóa trước `files`.
    for (const table of [t.videoJobs, t.items, t.posts, t.needs, t.files, t.members, t.users]) {
      await tx.delete(table);
    }
    await tx.insert(t.members).values(SAMPLE_MEMBERS);
    await tx.insert(t.users).values(
      SAMPLE_TEACHERS.map((teacher) => ({
        ...teacher,
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: new Date(),
        teacherConfirmedAt: new Date(),
      })),
    );
    await tx
      .insert(t.needs)
      .values(NEEDS.map((need) => ({ ...need, browserId: crypto.randomUUID() })));

    const postIds = new Map<string, string>();
    for (const { items: _, body, ...post } of data.posts) {
      const [row] = await tx
        .insert(t.posts)
        .values({ ...post, body: document(body), status: "published" })
        .returning({ id: t.posts.id });
      if (row) postIds.set(post.slug, row.id);
    }

    for (const { file, experiments, ...item } of data.items) {
      const fileId = await addFile(tx, store, { ...item, file });
      const guide = data.posts.find((post) => post.items.includes(item.slug));
      const [row] = await tx
        .insert(t.items)
        .values({
          ...item,
          fileId,
          guidePostId: guide ? postIds.get(guide.slug) : undefined,
          searchText: searchText(item.title, item.summary ?? ""),
        })
        .returning({ id: t.items.id });
      if (!row) continue;
      if (experiments?.length) {
        await tx.insert(t.experiments).values(
          experiments.map((experiment, index) => ({
            ...experiment,
            itemId: row.id,
            position: index + 1,
          })),
        );
      }
      for (const post of data.posts) {
        const position = post.items.indexOf(item.slug);
        const postId = postIds.get(post.slug);
        if (position >= 0 && postId) {
          await tx.insert(t.postItems).values({ postId, itemId: row.id, position: position + 1 });
        }
      }
    }
  });
}
