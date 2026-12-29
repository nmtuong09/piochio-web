import { createHash, randomBytes } from "node:crypto";
import type { ItemFormValues, ItemSave } from "@piochio/contracts";
import { type Actor, hideItem, publishItem, rejectReview, saveItem } from "@piochio/core";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Email } from "../email/outbox.ts";
import { deleteExpired } from "../jobs/cleanup.ts";
import { type Jobs, type Queue, startQueue } from "../jobs/queue.ts";
import { sendReviewNotice } from "../jobs/review-notice.ts";
import { testDatabase } from "../test/database.ts";
import { publishingUnitOfWork } from "./publishing.ts";
import { experiments, files, items, members, publications } from "./schema/index.ts";
import { addToolItems } from "./tool-items.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let queue: Queue;
let now = new Date("2026-12-28T02:00:00Z");
let image: string;
let html: string;

const an: Actor = { kind: "member", email: "an@example.com", name: "[Mẫu] An" };
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

function deps() {
  return {
    uow: publishingUnitOfWork(env.db, async () => queue),
    clock: { now: () => now },
    tokens: {
      hash,
      make() {
        const token = randomBytes(32).toString("base64url");
        return { token, hash: hash(token) };
      },
    },
    ownHosts: ["localhost", "127.0.0.1"],
    toolEnabled: () => false,
  };
}

const values = (over: Partial<ItemFormValues> = {}): ItemFormValues => ({
  type: "app",
  group: "0",
  experiments: "",
  title: "Đố vui phân số",
  summary: "Mô tả ngắn",
  description: "",
  grades: ["thcs"],
  subjects: ["toan"],
  areas: [],
  purposes: ["on"],
  link: "",
  guide: "",
  ai: "0",
  callsAi: "0",
  author: "Nhóm Piochio",
  source: "",
  rights: true,
  reviewer: "[Mẫu] Bình",
  ...over,
});
const input = (over: Partial<ItemFormValues> = {}, rest: Partial<ItemSave> = {}) => ({
  itemId: null as string | null,
  values: values(over),
  imageIds: [image],
  fileId: html as string | null,
  ...rest,
});
const value = <T>(result: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};
const gapsOf = (result: unknown) =>
  (result as { error: { gaps?: { field: string }[] } }).error.gaps?.map((gap) => gap.field);
const statusOf = async (id: string) =>
  (await env.db.select().from(items).where(eq(items.id, id)))[0]?.status;
const jobs = async () =>
  (
    await env.db.$client.query(
      "select data from pgboss.job where name = 'email.review-notice' order by created_on",
    )
  ).rows.map((row) => row.data as Jobs["email.review-notice"]);
const publish = (id: string, version: number, over = {}) =>
  publishItem(deps())(an, {
    itemId: id,
    version,
    reviewer: "[Mẫu] Bình",
    rights: true,
    ...over,
  });

beforeAll(async () => {
  env = await testDatabase();
  queue = await startQueue(env.url("piochio_app"), "web");
  await env.db.insert(members).values([
    { email: "an@example.com", name: "[Mẫu] An" },
    { email: "binh@example.com", name: "[Mẫu] Bình" },
  ]);
  const add = async (kind: "image" | "app_html") => {
    const [row] = await env.db
      .insert(files)
      .values({
        storageKey: `thu/${kind}`,
        kind,
        originalName: kind,
        mime: "text/plain",
        sizeBytes: 1,
        sha256: "0".repeat(64),
      })
      .returning({ id: files.id });
    return row?.id as string;
  };
  image = await add("image");
  html = await add("app_html");
});
afterAll(async () => {
  await queue.stop();
  await env.close();
});

describe("lưu và đăng mục", () => {
  test("chỉ thành viên nhóm làm được", async () => {
    const guest = await saveItem(deps())({ kind: "guest" }, input());
    expect(guest).toEqual({ ok: false, error: { code: "FORBIDDEN" } });
  });

  test("FR-ND-01: nháp lưu được dù thiếu; tên trùng và link trỏ về trang này bị từ chối", async () => {
    const draft = value(
      await saveItem(deps())(an, {
        ...input({ title: "", summary: "", grades: [], subjects: [] }),
        imageIds: [],
        fileId: null,
      }),
    );
    expect(draft.status).toBe("draft");
    expect(draft.slug).toMatch(/^nhap-/);

    value(await saveItem(deps())(an, input({ title: "Tên đã có" })));
    expect(gapsOf(await saveItem(deps())(an, input({ title: "ten  da co" })))).toContain("title");
    const own = await saveItem(deps())(an, {
      ...input({ title: "Link lạ", link: "https://localhost/x" }),
      fileId: null,
    });
    expect(gapsOf(own)).toEqual(["link"]);
  });

  test("BR-01 BR-03: thiếu xác nhận quyền, thiếu người xem hoặc tự xem thì không đăng được", async () => {
    const item = value(await saveItem(deps())(an, input({ title: "Cần người xem" })));
    for (const over of [
      { rights: false },
      { reviewer: "" },
      { reviewer: "[Mẫu] An" },
      { reviewer: "Ai đó" },
    ]) {
      const result = await publish(item.id, item.version, over);
      expect(result.ok).toBe(false);
      expect(gapsOf(result)).toEqual(["rights" in over ? "rights" : "reviewer"]);
    }
    expect(await statusOf(item.id)).toBe("draft");
  });

  test("FR-ND-02: đăng, sửa chữ thì lưu luôn, thay file phải chọn lại, ẩn rồi hiện lại", async () => {
    const before = (await jobs()).length;
    const item = value(await saveItem(deps())(an, input({ title: "Đua xe phân số" })));
    const live = value(await publish(item.id, item.version));
    expect(live).toMatchObject({ slug: "dua-xe-phan-so", status: "published" });
    expect((await jobs()).length).toBe(before + 1);

    const text = input(
      { title: "Đua xe phân số", summary: "Mới", reviewer: "" },
      { version: live.version },
    );
    const edited = value(await saveItem(deps())(an, { ...text, itemId: item.id }));
    expect((await jobs()).length).toBe(before + 1);

    const swap = await saveItem(deps())(an, {
      ...text,
      itemId: item.id,
      fileId: null,
      values: values({ title: "Đua xe phân số", link: "https://thu.example/", reviewer: "" }),
      version: edited.version,
    });
    expect(gapsOf(swap)).toEqual(["reviewer"]);

    // Người khác vừa sửa: bản cũ bị từ chối.
    expect(await saveItem(deps())(an, { ...text, itemId: item.id })).toEqual({
      ok: false,
      error: { code: "CONFLICT" },
    });

    const hidden = value(await hideItem(deps())(an, item.id));
    expect(hidden.status).toBe("hidden");
    expect(gapsOf(await publish(item.id, hidden.version, { reviewer: "" }))).toEqual(["reviewer"]);
    expect(value(await publish(item.id, hidden.version)).slug).toBe("dua-xe-phan-so");
  });

  test("BR-03: email có link 'Tôi chưa xem'; bấm thì mục ẩn, link dùng một lần, hạn 7 ngày", async () => {
    const item = value(await saveItem(deps())(an, input({ title: "Mục bị chối" })));
    value(await publish(item.id, item.version));
    const job = (await jobs()).at(-1) as Jobs["email.review-notice"];

    const sent: Email[] = [];
    await sendReviewNotice(
      env.db,
      { send: async (email) => void sent.push(email) },
      "http://localhost:3000",
      job,
    );
    expect(sent[0]?.to).toBe("binh@example.com");
    expect(sent[0]?.text).toContain(`/xem-lai/${job.token}`);

    now = new Date("2027-01-05T02:00:00Z");
    expect((await rejectReview(deps())(job.token)).ok).toBe(false);
    now = new Date("2026-12-29T02:00:00Z");
    expect(await rejectReview(deps())(job.token)).toEqual({ ok: true, value: { hidden: true } });
    expect(await statusOf(item.id)).toBe("hidden");
    expect((await rejectReview(deps())(job.token)).ok).toBe(false);
  });

  test("thí nghiệm: cần ít nhất một, dòng sai không lưu; mục gọi AI chưa nối thì không đăng", async () => {
    const wrong = await saveItem(deps())(
      an,
      input({ title: "Lab sai", group: "1", experiments: "A | Văn | ?" }),
    );
    expect(gapsOf(wrong)).toEqual(["experiments"]);

    const lab = value(
      await saveItem(deps())(
        an,
        input({ title: "Phòng quang", group: "1", experiments: "Thấu kính | Vật lí | Ảnh ở đâu?" }),
      ),
    );
    value(await publish(lab.id, lab.version));
    const rows = await env.db.select().from(experiments).where(eq(experiments.itemId, lab.id));
    expect(rows.map((row) => [row.slug, row.subject])).toEqual([["thau-kinh", "ly"]]);

    const ai = value(await saveItem(deps())(an, input({ title: "Công cụ mới", group: "2" })));
    expect(gapsOf(await publish(ai.id, ai.version))).toEqual(["callsAi"]);
    expect(await env.db.select().from(publications).where(eq(publications.itemId, ai.id))).toEqual(
      [],
    );
  });

  test("việc hằng ngày chỉ xóa file không ai dùng đã quá 7 ngày", async () => {
    const old = new Date(Date.now() - 8 * 86_400_000);
    const add = async (storageKey: string) => {
      await env.db.insert(files).values({
        storageKey,
        kind: "image",
        originalName: "a",
        mime: "image/png",
        sizeBytes: 1,
        sha256: "0".repeat(64),
        createdAt: old,
      });
    };
    await add("thu/mo-coi");
    await env.db.update(files).set({ createdAt: old }).where(eq(files.id, image));
    const deleted: string[] = [];
    const store = {
      get: async () => null,
      put: async () => {},
      delete: async (key: string) => void deleted.push(key),
    };
    await deleteExpired(env.db, store);
    await deleteExpired(env.db, store);
    expect(deleted).toEqual(["thu/mo-coi"]);
  });
});

describe("mục công cụ AI tạo bằng lệnh", () => {
  test("FR-ND-02: thêm ảnh và chọn người xem là đăng được, chạy lại không tạo trùng", async () => {
    const tool = {
      aiToolKey: "exam" as const,
      slug: "soan-de",
      title: "Soạn đề kiểm tra",
      summary: "Mô tả ngắn",
      description: "",
      grades: ["thcs"],
      subjects: ["toan"],
      areas: [],
      purposes: ["de"],
    };
    expect(await addToolItems(env.db, [tool])).toEqual(["soan-de"]);
    expect(await addToolItems(env.db, [tool])).toEqual([]);
    const [row] = await env.db.select().from(items).where(eq(items.slug, "soan-de"));
    const id = row?.id ?? "";

    const on = { ...deps(), toolEnabled: () => true };
    const stored = await on.uow.run(async (tx) => ({
      ok: true as const,
      value: await tx.items.formValues(id),
    }));
    const saved = value(
      await saveItem(on)(an, {
        itemId: id,
        version: row?.version ?? 0,
        values: value(stored),
        imageIds: [image],
        fileId: null,
      }),
    );
    const request = { itemId: id, version: saved.version, reviewer: "[Mẫu] Bình", rights: true };
    expect(gapsOf(await publishItem(deps())(an, request))).toEqual(["callsAi"]);
    expect(value(await publishItem(on)(an, request)).slug).toBe("soan-de");
    expect(await statusOf(id)).toBe("published");
  });
});
