import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PostFormValues } from "@piochio/contracts";
import {
  type Actor,
  hidePost,
  publishPost,
  rejectReview,
  savePost,
  seeNeed,
  sendNeed,
} from "@piochio/core";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { Email } from "../email/outbox.ts";
import { deleteExpired } from "../jobs/cleanup.ts";
import { type Jobs, type Queue, startQueue } from "../jobs/queue.ts";
import { sendReviewNotice } from "../jobs/review-notice.ts";
import { testDatabase } from "../test/database.ts";
import { countUnseenNeeds, findPost, findTeamPost, listBlogPosts, listNeeds } from "./blog.ts";
import { findItemBySlug } from "./catalog.ts";
import { needsUnitOfWork } from "./needs.ts";
import { findImage, publishingUnitOfWork } from "./publishing.ts";
import { files, items, members, needs, posts } from "./schema/index.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let queue: Queue;
let now = new Date("2026-12-28T02:00:00Z");
let image: string;
let item: string;

const an: Actor = { kind: "member", email: "an@example.com", name: "[Mẫu] An" };
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const clock = { now: () => now };
const deps = () => ({
  uow: publishingUnitOfWork(env.db, async () => queue),
  clock,
  tokens: {
    hash,
    make() {
      const token = randomBytes(32).toString("base64url");
      return { token, hash: hash(token) };
    },
  },
  ownHosts: ["localhost"],
  toolEnabled: () => false,
});

const body = (text: string, ...more: unknown[]) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }, ...more],
});
const values = (over: Partial<PostFormValues> = {}): PostFormValues => ({
  title: "Cách chơi đố vui",
  summary: "Mô tả ngắn",
  category: "huong-dan",
  items: [item],
  body: body("Mở game trước giờ học."),
  ai: "0",
  rights: true,
  reviewer: "[Mẫu] Bình",
  ...over,
});
const value = <T>(result: { ok: true; value: T } | { ok: false; error: unknown }): T => {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
};
const gapsOf = (result: unknown) =>
  (result as { error: { gaps?: { field: string }[] } }).error.gaps?.map((gap) => gap.field);
const create = async (over: Partial<PostFormValues> = {}, coverId: string | null = null) =>
  value(await savePost(deps())(an, { postId: null, values: values(over), coverId }));
const publish = (id: string, version: number, over = {}) =>
  publishPost(deps())(an, { postId: id, version, reviewer: "[Mẫu] Bình", rights: true, ...over });
const stored = async (id: string) => (await env.db.select().from(posts).where(eq(posts.id, id)))[0];

beforeAll(async () => {
  env = await testDatabase();
  queue = await startQueue(env.url("piochio_app"), "web");
  await env.db.insert(members).values([
    { email: "an@example.com", name: "[Mẫu] An" },
    { email: "binh@example.com", name: "[Mẫu] Bình" },
    { email: "chi@example.com", name: "[Mẫu] Chi" },
  ]);
  const [game] = await env.db
    .insert(items)
    .values({
      slug: "do-vui",
      title: "Đố vui",
      type: "app",
      appGroup: "game",
      searchText: "do vui",
    })
    .returning({ id: items.id });
  item = game?.id as string;
  const [row] = await env.db
    .insert(files)
    .values({
      storageKey: "thu/anh",
      kind: "image",
      originalName: "anh.png",
      mime: "image/png",
      sizeBytes: 1,
      sha256: "0".repeat(64),
    })
    .returning({ id: files.id });
  image = row?.id as string;
});
afterAll(async () => {
  await queue.stop();
  await env.close();
});

describe("bài blog", () => {
  test("chỉ thành viên nhóm làm được", async () => {
    const teacher: Actor = { kind: "teacher", userId: randomUUID() };
    const input = { postId: null, values: values(), coverId: null };
    expect(await savePost(deps())(teacher, input)).toMatchObject({ error: { code: "FORBIDDEN" } });
    expect(await hidePost(deps())(teacher, randomUUID())).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  });

  test("FR-BL-04 BR-01 BR-03: thiếu mục gắn, quyền hoặc người xem thì không đăng được", async () => {
    const draft = await create({ items: [], title: "Bài thiếu" });
    expect(gapsOf(await publish(draft.id, draft.version))).toEqual(["item"]);
    const post = await create({ title: "Bài đủ" });
    expect(gapsOf(await publish(post.id, post.version, { rights: false }))).toEqual(["rights"]);
    for (const reviewer of ["", "[Mẫu] An", "Người lạ"]) {
      expect(gapsOf(await publish(post.id, post.version, { reviewer }))).toEqual(["reviewer"]);
    }
    expect((await stored(post.id))?.status).toBe("draft");
  });

  test("FR-BL-01 FR-BL-02: đăng thì ra danh sách, hiện làm hướng dẫn của mục; ẩn thì mất", async () => {
    const post = await create({}, image);
    expect((await findImage(env.db, image))?.published).toBe(false);
    const live = value(await publish(post.id, post.version));
    expect(live.slug).toBe("cach-choi-do-vui");
    expect((await listBlogPosts(env.db, {})).map((p) => p.slug)).toContain(live.slug);
    expect(await listBlogPosts(env.db, { category: "tin-piochio" })).toEqual([]);
    expect((await findImage(env.db, image))?.published).toBe(true);
    expect((await findItemBySlug(env.db, "do-vui"))?.guideSlug).toBe(live.slug);

    value(await hidePost(deps())(an, post.id));
    expect((await listBlogPosts(env.db, {})).map((p) => p.slug)).not.toContain(live.slug);
    expect((await findItemBySlug(env.db, "do-vui"))?.guideSlug).toBeNull();
  });

  test("bài đã đăng: sửa tiêu đề thì lưu luôn, sửa nội dung phải chọn lại người xem", async () => {
    const post = await create({ title: "Bài sửa" });
    const live = value(await publish(post.id, post.version));
    const edit = (version: number, over: Partial<PostFormValues>) =>
      savePost(deps())(an, {
        postId: post.id,
        version,
        coverId: null,
        values: values({ title: "Bài sửa", reviewer: "", ...over }),
      });
    const renamed = value(await edit(live.version, { title: "Bài sửa chính tả" }));
    expect(renamed.slug).toBe(live.slug);
    expect(gapsOf(await edit(renamed.version, { body: body("Nội dung khác.") }))).toEqual([
      "reviewer",
    ]);
    value(await edit(renamed.version, { body: body("Nội dung khác."), reviewer: "[Mẫu] Bình" }));
    expect(await edit(renamed.version, {})).toMatchObject({ error: { code: "CONFLICT" } });
  });

  test("dán mã độc: chỉ giữ thẻ được phép", async () => {
    const dirty = body("Chữ sạch", { type: "script", content: [] });
    const post = await create({ title: "Bài dán", body: dirty });
    expect((await findPost(env.db, post.slug))?.body).toEqual(body("Chữ sạch"));
  });

  test("BR-03: email của bài trỏ về blog; bấm 'Tôi chưa xem' thì bài ẩn", async () => {
    const post = await create({ title: "Bài xem lại" });
    value(await publish(post.id, post.version));
    const { rows } = await env.db.$client.query(
      "select data from pgboss.job where name = 'email.review-notice' order by created_on desc limit 1",
    );
    const job = rows[0]?.data as Jobs["email.review-notice"];
    const sent: Email[] = [];
    await sendReviewNotice(
      env.db,
      { send: async (mail) => void sent.push(mail) },
      "http://localhost:3000",
      job,
    );
    expect(sent[0]?.to).toBe("binh@example.com");
    expect(sent[0]?.text).toContain("http://localhost:3000/blog/bai-xem-lai");
    expect(await rejectReview(deps())(job.token)).toEqual({ ok: true, value: { hidden: true } });
    expect((await stored(post.id))?.status).toBe("hidden");
  });

  test("BR-03: link của lần đăng cũ không ẩn bản mà người khác đã xem lại", async () => {
    const post = await create({ title: "Bài hai người xem" });
    const lastToken = async () => {
      const { rows } = await env.db.$client.query(
        "select data from pgboss.job where name = 'email.review-notice' order by created_on desc limit 1",
      );
      return rows[0]?.data.token as string;
    };
    value(await publish(post.id, post.version));
    const old = await lastToken();
    const hidden = value(await hidePost(deps())(an, post.id));
    value(await publish(post.id, hidden.version, { reviewer: "[Mẫu] Chi" }));
    const fresh = await lastToken();

    expect(await rejectReview(deps())(old)).toEqual({ ok: true, value: { hidden: false } });
    expect((await stored(post.id))?.status).toBe("published");
    expect(await rejectReview(deps())(fresh)).toEqual({ ok: true, value: { hidden: true } });
    expect((await stored(post.id))?.status).toBe("hidden");
  });

  test("tên bắt đầu bằng 'Nhập': ẩn, đổi tên rồi đăng lại vẫn giữ đường dẫn", async () => {
    const post = await create({ title: "Nhập môn Scratch" });
    expect(value(await publish(post.id, post.version)).slug).toBe("nhap-mon-scratch");
    const hidden = value(await hidePost(deps())(an, post.id));
    const renamed = value(
      await savePost(deps())(an, {
        postId: post.id,
        version: hidden.version,
        coverId: null,
        values: values({ title: "Nhập môn Scratch lớp 6" }),
      }),
    );
    expect(value(await publish(post.id, renamed.version)).slug).toBe("nhap-mon-scratch");
  });

  test("mục đính kèm đổi đường dẫn trong lúc soạn bài thì bài vẫn giữ mục đó", async () => {
    const [draft] = await env.db
      .insert(items)
      .values({
        slug: "nhap-0a1b2c3d",
        title: "Mục nháp",
        type: "app",
        appGroup: "game",
        searchText: "muc nhap",
      })
      .returning({ id: items.id });
    const attached = draft?.id as string;
    const post = await create({ title: "Bài gắn nháp", items: [attached] });
    await env.db.update(items).set({ slug: "muc-nhap" }).where(eq(items.id, attached));
    value(
      await savePost(deps())(an, {
        postId: post.id,
        version: post.version,
        coverId: null,
        // Mã không còn trong database thì bỏ, không báo lỗi.
        values: values({ title: "Bài gắn nháp", items: [attached, randomUUID()] }),
      }),
    );
    expect((await findPost(env.db, post.slug))?.items).toEqual(["muc-nhap"]);
    expect((await findTeamPost(env.db, post.slug))?.values.items).toEqual([attached]);
  });
});

describe("nhu cầu", () => {
  const input = {
    grade: "thcs" as const,
    topic: "toan",
    description: "Cần trò chơi ôn hệ phương trình.",
    email: "",
  };
  const needDeps = () => ({ uow: needsUnitOfWork(env.db), clock });

  test("FR-DG-03: lần thứ 4 trong ngày bị chặn, kể cả gửi cùng lúc; hôm sau gửi được", async () => {
    const browser = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => sendNeed(needDeps())(input, browser)),
    );
    expect(results.filter((result) => result.ok)).toHaveLength(3);
    // 23:59 cùng ngày giờ Việt Nam vẫn chặn; qua nửa đêm thì được.
    now = new Date("2026-12-28T16:59:00Z");
    expect((await sendNeed(needDeps())(input, browser)).ok).toBe(false);
    now = new Date("2026-12-28T17:01:00Z");
    expect((await sendNeed(needDeps())(input, browser)).ok).toBe(true);
  });

  test("FR-QT-01: lĩnh vực mầm non lưu riêng; đánh dấu đã xem ghi tên người xem", async () => {
    await sendNeed(needDeps())({ ...input, grade: "mam-non", topic: "ngon-ngu" }, randomUUID());
    const [row] = await env.db.select().from(needs).where(eq(needs.area, "ngon-ngu"));
    expect(row?.subject).toBeNull();
    value(await seeNeed(needDeps())(an, row?.id as string));
    const [seen] = await env.db
      .select()
      .from(needs)
      .where(eq(needs.id, row?.id as string));
    expect(seen?.seenByName).toBe("[Mẫu] An");
  });

  test("FR-QT-01: nhu cầu chưa xem luôn hiện dù cũ hơn 200 nhu cầu; lọc ở máy chủ", async () => {
    const many = Array.from({ length: 201 }, (_, n) => ({
      grade: "thpt",
      subject: "hoa",
      content: `Đã xem ${n}`,
      browserId: randomUUID(),
      createdAt: new Date(now.getTime() + n * 1000),
      seenAt: now,
      seenByName: "[Mẫu] An",
    }));
    await env.db.insert(needs).values([
      ...many,
      {
        grade: "thpt",
        subject: "hoa",
        content: "Cũ chưa xem",
        browserId: randomUUID(),
        createdAt: new Date(now.getTime() - 86_400_000),
      },
    ]);
    const all = await listNeeds(env.db);
    expect(all.filter((need) => !need.seenAt)).toHaveLength(await countUnseenNeeds(env.db));
    const chosen = await listNeeds(env.db, { grade: "thpt", topic: "hoa" });
    expect(chosen).toHaveLength(201);
    expect(chosen.at(-1)?.content).toBe("Cũ chưa xem");
    expect(await listNeeds(env.db, { grade: "thcs", topic: "hoa" })).toEqual([]);
  });

  test("FR-DG-03 BR-11: nhu cầu quá 12 tháng bị xóa", async () => {
    await env.db.insert(needs).values({
      grade: "thcs",
      subject: "toan",
      content: "Cũ",
      browserId: randomUUID(),
      createdAt: new Date(Date.now() - 400 * 86_400_000),
    });
    await deleteExpired(env.db, { delete: async () => {} } as never);
    expect(await env.db.select().from(needs).where(eq(needs.content, "Cũ"))).toEqual([]);
  });
});
