import { randomUUID } from "node:crypto";
import {
  type Actor,
  addComment,
  decideReport,
  deleteComment,
  editComment,
  hideComment,
  rateItem,
  remindReports,
  sendReport,
} from "@piochio/core";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { type Queue, startQueue } from "../jobs/queue.ts";
import { testDatabase } from "../test/database.ts";
import { addItem } from "../test/fixtures.ts";
import {
  communityUnitOfWork,
  countOpenReports,
  listComments,
  listRatings,
  listReports,
  setDutyWeek,
} from "./community.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let queue: Queue;
/** Thứ Hai 28/12/2026, 9 giờ sáng giờ Việt Nam. */
let now = new Date("2026-12-28T02:00:00Z");
let postId = "";

const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;
const uow = () => communityUnitOfWork(env.db, async () => queue);
const deps = () => ({
  uow: uow(),
  clock: { now: () => now },
  teamEmail: "nhom@example.com",
  appOrigin: "http://localhost:3000",
});
const mails = async () =>
  (await rows("select data from pgboss.job where name = 'email.send' order by created_on")).map(
    (row) => row.data as { to: string; subject: string; text: string },
  );

const teacher = async (): Promise<Extract<Actor, { kind: "teacher" }>> => {
  const [user] = await rows(
    `insert into users (name, email, terms_version, terms_accepted_at, teacher_confirmed_at)
     values ('[Mẫu] Cô', $1, 'v1', now(), now()) returning id`,
    [`${randomUUID()}@example.com`],
  );
  return { kind: "teacher", userId: user.id };
};
const member: Actor = { kind: "member", email: "truc@example.com", name: "[Mẫu] Trực" };
const item = async () => (await addItem(env.db, `muc-${randomUUID().slice(0, 8)}`)).id;
const used = (itemId: string, userId: string) =>
  rows("insert into item_users (item_id, user_id) values ($1, $2)", [itemId, userId]);
const comment = async (actor: Actor, text = "Hay quá") => {
  const made = await addComment(deps())(actor, postId, text);
  if (!made.ok) throw new Error(made.error.code);
  return made.value.id;
};
const note = { reason: "wrong_knowledge" as const, note: "" };

beforeAll(async () => {
  env = await testDatabase();
  queue = await startQueue(env.url("piochio_app"), "web");
  await rows("insert into members (email, name) values ('truc@example.com', '[Mẫu] Trực')");
  await rows(
    `insert into users (name, email, terms_version, terms_accepted_at)
     values ('[Mẫu] Trực', 'truc@example.com', 'v1', now())`,
  );
  const [post] = await rows(
    `insert into posts (slug, title, summary, category, body, status, published_at, author_name)
     values ('bai', 'Bài thử', 'Tóm tắt', 'huong-dan', '{}', 'published', now(), 'Nhóm')
     returning id`,
  );
  postId = post.id;
});
afterAll(async () => {
  await queue.stop();
  await env.close();
});
beforeEach(async () => {
  now = new Date("2026-12-28T02:00:00Z");
  await rows("delete from reports");
  await rows("delete from comments");
  await rows("delete from pgboss.job");
});

describe("bình luận", () => {
  test("FR-BL-05: khách không gửi được; chỉ người viết sửa, xóa; thành viên ẩn", async () => {
    const author = await teacher();
    const other = await teacher();
    expect(await addComment(deps())({ kind: "guest" }, postId, "a")).toMatchObject({
      error: { code: "UNAUTHENTICATED" },
    });
    const id = await comment(author);
    expect(await editComment(deps())(other, id, "sửa trộm")).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
    expect((await editComment(deps())(author, id, "Đã sửa")).ok).toBe(true);
    expect(await listComments(env.db, postId)).toMatchObject([{ content: "Đã sửa" }]);
    expect(await hideComment(deps())(other, id)).toMatchObject({ error: { code: "FORBIDDEN" } });
    expect((await hideComment(deps())(member, id)).ok).toBe(true);
    expect(await editComment(deps())(author, id, "lại")).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    const second = await comment(author, "Câu hai");
    expect((await deleteComment(deps())(author, second)).ok).toBe(true);
    expect((await listComments(env.db, postId)).map((row) => row.status)).toEqual(["hidden"]);
  });

  test("bài chưa đăng thì không nhận bình luận", async () => {
    await rows("update posts set status = 'hidden' where id = $1", [postId]);
    expect(await addComment(deps())(await teacher(), postId, "a")).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    await rows("update posts set status = 'published' where id = $1", [postId]);
  });
});

describe("báo cáo", () => {
  test("FR-DG-02: báo trùng chỉ tính một, quá 5 lần một ngày thì chặn", async () => {
    const actor = await teacher();
    const first = await item();
    await sendReport(deps())(actor, { itemId: first }, note);
    expect((await sendReport(deps())(actor, { itemId: first }, note)).ok).toBe(true);
    expect(await rows("select 1 from reports")).toHaveLength(1);
    for (let i = 0; i < 4; i += 1) {
      await sendReport(deps())(actor, { itemId: await item() }, note);
    }
    const sixth = await item();
    expect(await sendReport(deps())(actor, { itemId: sixth }, note)).toMatchObject({
      error: { code: "REPORT_LIMIT" },
    });
    now = new Date("2026-12-29T02:00:00Z");
    expect((await sendReport(deps())(actor, { itemId: sixth }, note)).ok).toBe(true);
  });

  test("email tới nhóm và người trực; lý do trẻ em thì tiêu đề bắt đầu bằng GẤP", async () => {
    await setDutyWeek(env.db, "2026-12-28", "Truc@example.com");
    await sendReport(deps())(
      await teacher(),
      { itemId: await item() },
      {
        reason: "not_for_children",
        note: "Có hình không hợp",
      },
    );
    const sent = await mails();
    expect(sent.map((mail) => mail.to).sort()).toEqual(["nhom@example.com", "truc@example.com"]);
    expect(sent[0]?.subject.startsWith("GẤP ")).toBe(true);
    expect(sent[0]?.text).toContain("Có hình không hợp");
    await rows("delete from duty_weeks");
  });

  test("BR-12: quyết định ẩn thì ẩn luôn nội dung; quyết định rồi không quyết lại", async () => {
    const actor = await teacher();
    const itemId = await item();
    const commentId = await comment(await teacher(), "Bình luận xấu");
    await sendReport(deps())(actor, { itemId }, note);
    await sendReport(deps())(actor, { commentId }, note);
    const [a, b] = await listReports(env.db);
    const decide = decideReport(deps());
    expect(await decide(actor, a?.id ?? "", { decision: "hidden", note: "x" })).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
    for (const report of [a, b]) {
      expect(
        (await decide(member, report?.id ?? "", { decision: "hidden", note: "Đúng" })).ok,
      ).toBe(true);
    }
    expect((await rows("select status from items where id = $1", [itemId]))[0]?.status).toBe(
      "hidden",
    );
    expect((await rows("select status from comments where id = $1", [commentId]))[0]?.status).toBe(
      "hidden",
    );
    expect(await decide(member, a?.id ?? "", { decision: "kept", note: "y" })).toMatchObject({
      error: { code: "CONFLICT" },
    });
    expect(await countOpenReports(env.db)).toBe(0);
  });

  test("người viết xóa bình luận đang bị báo cáo: nhóm vẫn đọc được chữ", async () => {
    const author = await teacher();
    const commentId = await comment(author, "Chữ trước khi xóa");
    await sendReport(deps())(await teacher(), { commentId }, note);
    await deleteComment(deps())(author, commentId);
    expect((await listReports(env.db))[0]?.label).toContain("Chữ trước khi xóa");
    const [report] = await listReports(env.db);
    expect(
      (await decideReport(deps())(member, report?.id ?? "", { decision: "kept", note: "Đã xóa" }))
        .ok,
    ).toBe(true);
  });

  test("người viết sửa bình luận đang bị báo cáo: nhóm thấy cả chữ cũ và chữ mới", async () => {
    const author = await teacher();
    const commentId = await comment(author, "Chữ xấu");
    await sendReport(deps())(await teacher(), { commentId }, note);
    expect((await listReports(env.db))[0]?.label).not.toContain("đã sửa");
    await editComment(deps())(author, commentId, "Chữ hiền");
    const label = (await listReports(env.db))[0]?.label;
    expect(label).toContain("Chữ xấu");
    expect(label).toContain('đã sửa thành: "Chữ hiền"');
  });

  test("mục bị ẩn rồi đăng lại: người từng báo cáo gửi tiếp thì tính là báo cáo mới", async () => {
    const actor = await teacher();
    const itemId = await item();
    const decide = async (decision: "hidden" | "kept") =>
      decideReport(deps())(member, (await listReports(env.db))[0]?.id ?? "", {
        decision,
        note: "Sai công thức",
      });
    await sendReport(deps())(actor, { itemId }, note);
    await decide("hidden");
    await rows("update items set status = 'published' where id = $1", [itemId]);
    await rows("delete from pgboss.job");
    expect((await sendReport(deps())(actor, { itemId }, note)).ok).toBe(true);
    expect(await countOpenReports(env.db)).toBe(1);
    expect(await mails()).toHaveLength(1);
    expect((await listReports(env.db))[0]?.note).toBe("Lần trước đã ẩn: Sai công thức");
    // Nhóm đã xem và giữ nguyên thì báo lại vẫn chỉ tính một.
    await decide("kept");
    expect((await sendReport(deps())(actor, { itemId }, note)).ok).toBe(true);
    expect(await countOpenReports(env.db)).toBe(0);
  });

  test("FR-QT-01: giờ 47 chưa nhắc; quá 48 giờ nhắc đúng một lần, vẫn chưa xong", async () => {
    await sendReport(deps())(await teacher(), { itemId: await item() }, note);
    await rows("delete from pgboss.job");
    now = new Date(now.getTime() + 47 * 3_600_000);
    expect(await remindReports(deps())()).toEqual({ ok: true, value: 0 });
    now = new Date(now.getTime() + 2 * 3_600_000);
    expect(await remindReports(deps())()).toEqual({ ok: true, value: 1 });
    expect(await remindReports(deps())()).toEqual({ ok: true, value: 0 });
    expect(await mails()).toHaveLength(1);
    expect(await countOpenReports(env.db)).toBe(1);
  });
});

describe("chấm sao", () => {
  test("FR-DG-01, BR-04: phải dùng rồi mới chấm, chấm lại thì sửa, thành viên không chấm", async () => {
    const actor = await teacher();
    const itemId = await item();
    const rate = rateItem(deps());
    expect(await rate(actor, itemId, { stars: 5, text: "" })).toMatchObject({
      error: { code: "NOT_USED" },
    });
    await used(itemId, actor.userId);
    expect((await rate(actor, itemId, { stars: 5, text: "Tốt" })).ok).toBe(true);
    expect((await rate(actor, itemId, { stars: 2, text: "Đổi ý" })).ok).toBe(true);
    expect(await listRatings(env.db, itemId)).toMatchObject([{ stars: 2, content: "Đổi ý" }]);
    expect(await rate(member, itemId, { stars: 5, text: "" })).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
  });

  test("BR-04: người đã chấm mà sau đó vào nhóm thì điểm thôi tính", async () => {
    const actor = await teacher();
    const itemId = await item();
    await used(itemId, actor.userId);
    await rateItem(deps())(actor, itemId, { stars: 5, text: "" });
    expect(await listRatings(env.db, itemId)).toHaveLength(1);
    await rows("insert into members (email, name) select email, 'x' from users where id = $1", [
      actor.userId,
    ]);
    expect(await listRatings(env.db, itemId)).toHaveLength(0);
  });
});
