import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { VideoValues } from "@piochio/contracts";
import {
  type Actor,
  approveStoryboard,
  cancelVideo,
  renderVideo,
  requestVideo,
  reviseVideo,
  writeStoryboard,
} from "@piochio/core";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { MOCK_VIDEO_FAIL, mockVideoMaker } from "../ai/mock-video.ts";
import { localFileStore } from "../files/local-store.ts";
import { deleteExpired } from "../jobs/cleanup.ts";
import { type Queue, startQueue } from "../jobs/queue.ts";
import { testDatabase } from "../test/database.ts";
import { failStuckVideos, findVideoFiles, videoUnitOfWork } from "./video.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let queue: Queue;
let dir: string;
const now = new Date("2026-12-28T02:00:00Z");

const rows = async (query: string, values: unknown[] = []) =>
  (await env.db.$client.query(query, values)).rows;

const deps = () => ({
  uow: videoUnitOfWork(env.db, async () => queue),
  clock: { now: () => now },
  weeklyLimit: 1,
  monthlyBudgetVnd: 3_000_000,
  termsVersion: "v1",
  maker: mockVideoMaker({ delayMs: 1 }),
  files: localFileStore(dir),
  hash: (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex"),
  appOrigin: "http://localhost:3000",
});

const teacher = async (): Promise<Extract<Actor, { kind: "teacher" }>> => {
  const [user] = await rows(
    `insert into users (name, email, terms_version, terms_accepted_at, teacher_confirmed_at)
     values ('[Mẫu]', $1, 'v1', now(), now()) returning id`,
    [`${randomUUID()}@example.com`],
  );
  return { kind: "teacher", userId: user.id };
};

const film = (over: Partial<VideoValues> = {}): VideoValues => ({
  ten: "Giọt nước",
  nd: "Giọt nước đi từ mây xuống biển.",
  kieu: "giay",
  khung: "Ngang, để chiếu lớp",
  dai: "45 giây",
  giong: "Giọng nữ",
  duyet: true,
  ...over,
});

const start = async (actor: Actor, over: Partial<VideoValues> = {}) => {
  const made = await requestVideo(deps())(actor, film(over));
  if (!made.ok) throw new Error(made.error.code);
  return made.value.id;
};
const job = async (id: string) => (await rows("select * from video_jobs where id = $1", [id]))[0];
const failStuck = () => failStuckVideos(env.db, async () => queue, "http://localhost:3000");
const lastMail = async () =>
  (
    await rows(
      "select data from pgboss.job where name = 'email.send' order by created_on desc, id desc limit 1",
    )
  )[0]?.data;
const money = (id: string) =>
  rows(
    "select status, actual_vnd, uses_credit from ai_requests where video_job_id = $1 order by created_at, reserved_vnd",
    [id],
  );

beforeAll(async () => {
  env = await testDatabase();
  queue = await startQueue(env.url("piochio_app"), "web");
  dir = await mkdtemp(join(tmpdir(), "phim-"));
});
afterAll(async () => {
  await queue.stop();
  await env.close();
  await rm(dir, { recursive: true, force: true });
});
beforeEach(async () => {
  await rows("delete from ai_requests");
});

describe("làm phim", () => {
  test("FR-PH-01: gửi, duyệt phân cảnh, dựng xong, có email, nhờ sửa được một lần", async () => {
    const actor = await teacher();
    const id = await start(actor);
    await writeStoryboard(deps())(id);
    expect((await job(id)).status).toBe("waiting_review");

    const scenes = (await job(id)).storyboard;
    scenes[0].text = "Câu thầy cô sửa";
    expect((await approveStoryboard(deps())(actor, id, scenes)).ok).toBe(true);
    await renderVideo(deps())(id);
    // Việc chạy hai lần vẫn chỉ có một phim.
    await renderVideo(deps())(id);
    const done = await job(id);
    expect(done.status).toBe("done");
    expect(done.expires_at.getTime() - now.getTime()).toBe(30 * 86_400_000);
    const files = await findVideoFiles(env.db, id, actor.userId);
    expect(files).toBeDefined();
    expect((await localFileStore(dir).get(`phim/${id}-0.vtt`))?.toString()).toContain(
      "Câu thầy cô sửa",
    );
    expect(await money(id)).toEqual([
      { status: "succeeded", actual_vnd: 500, uses_credit: false },
      { status: "succeeded", actual_vnd: 5000, uses_credit: false },
    ]);
    const mail = await rows("select data from pgboss.job where name = 'email.send'");
    expect(mail.at(-1).data.subject).toContain("Giọt nước");

    expect((await reviseVideo(deps())(actor, id, "Đọc chậm hơn")).ok).toBe(true);
    await renderVideo(deps())(id);
    expect((await job(id)).status).toBe("done");
    expect(await reviseVideo(deps())(actor, id, "Sửa nữa")).toEqual({
      ok: false,
      error: { code: "CONFLICT" },
    });
  });

  test("BR-15: mỗi lúc một phim, mỗi tuần một phim, phim dừng thì không tính", async () => {
    const actor = await teacher();
    const id = await start(actor);
    expect(await requestVideo(deps())(actor, film())).toMatchObject({
      error: { code: "FILM_IN_PROGRESS" },
    });
    expect((await cancelVideo(deps())(actor, id)).ok).toBe(true);
    const second = await start(actor, { duyet: false });
    await writeStoryboard(deps())(second);
    expect((await job(second)).status).toBe("rendering");
    await renderVideo(deps())(second);
    expect(await requestVideo(deps())(actor, film())).toMatchObject({
      error: { code: "NO_CREDIT" },
    });
  });

  test("tài khoản khác không xem, không sửa được phim", async () => {
    const owner = await teacher();
    const other = await teacher();
    const id = await start(owner);
    await writeStoryboard(deps())(id);
    expect(await cancelVideo(deps())(other, id)).toMatchObject({ error: { code: "NOT_FOUND" } });
    await approveStoryboard(deps())(owner, id, (await job(id)).storyboard);
    await renderVideo(deps())(id);
    expect(await findVideoFiles(env.db, id, other.userId)).toBeUndefined();
  });

  test("phim lỗi thì không mất lượt; sửa lỗi thì giữ phim cũ", async () => {
    const actor = await teacher();
    const broken = await start(actor, { nd: MOCK_VIDEO_FAIL });
    await writeStoryboard(deps())(broken);
    expect((await job(broken)).status).toBe("failed");
    expect((await lastMail()).subject).toBe('Phim "Giọt nước" làm chưa được');

    const id = await start(actor, { duyet: false });
    await writeStoryboard(deps())(id);
    await renderVideo(deps())(id);
    const before = (await job(id)).output_file_id;
    await reviseVideo(deps())(actor, id, MOCK_VIDEO_FAIL);
    await renderVideo(deps())(id);
    expect(await job(id)).toMatchObject({
      status: "done",
      error_code: "revise_failed",
      revision_count: 0,
      output_file_id: before,
    });
    expect((await lastMail()).subject).toBe('Phim "Giọt nước" sửa chưa được');
  });

  test("phim treo quá 3 giờ thì hỏng và trả lượt", async () => {
    const actor = await teacher();
    const id = await start(actor);
    await rows("update ai_requests set created_at = now() - interval '4 hours'");
    // Còn xếp hàng chờ tới lượt thì chưa phải là treo.
    await failStuck();
    expect((await job(id)).status).toBe("storyboarding");
    const working = (since: string) =>
      rows(
        `update pgboss.job set state = 'active', started_on = now() - $2::interval
         where data->>'jobId' = $1`,
        [id, since],
      );
    await working("2 hours");
    await failStuck();
    expect((await job(id)).status).toBe("storyboarding");
    await working("4 hours");
    await failStuck();
    expect((await lastMail()).subject).toBe('Phim "Giọt nước" làm chưa được');
    expect(await job(id)).toMatchObject({ status: "failed", error_code: "timeout" });
    expect((await requestVideo(deps())(actor, film())).ok).toBe(true);
  });

  test("FR-PH-02: quá 30 ngày thì xóa phim và file", async () => {
    const actor = await teacher();
    const id = await start(actor, { duyet: false });
    await writeStoryboard(deps())(id);
    await renderVideo(deps())(id);
    await rows("update video_jobs set expires_at = now() - interval '1 minute' where id = $1", [
      id,
    ]);
    await deleteExpired(env.db, localFileStore(dir));
    expect(await job(id)).toBeUndefined();
    expect(await localFileStore(dir).get(`phim/${id}-0.mp4`)).toBeNull();
    expect(await rows("select 1 from files where storage_key like $1", [`phim/${id}%`])).toEqual(
      [],
    );
  });

  test("BR-15: dừng phim nhiều lần trong ngày thì mất lượt phim của tuần", async () => {
    const actor = await teacher();
    const quit = async (rendering: boolean) => {
      const id = await start(actor, { duyet: !rendering });
      await writeStoryboard(deps())(id);
      expect((await cancelVideo(deps())(actor, id)).ok).toBe(true);
      return (await job(id)).error_code;
    };
    // Dừng khi đang dựng tính bằng ba lần dừng.
    expect(await quit(false)).toBe("cancelled");
    expect(await quit(true)).toBe("cancelled_render");
    expect(await quit(false)).toBe("cancelled_charged");
    expect(await requestVideo(deps())(actor, film())).toMatchObject({
      error: { code: "NO_CREDIT" },
    });
  });

  test("BR-07: phim dựng xong mà lưu file lỗi, hoặc máy lỗi không rõ, thì tiền vẫn ghi", async () => {
    const ready = async () => {
      const id = await start(await teacher(), { duyet: false });
      await writeStoryboard(deps())(id);
      return id;
    };
    const saved = await ready();
    const put = async () => {
      throw new Error("đầy đĩa");
    };
    await renderVideo({ ...deps(), files: { put, delete: async () => {} } })(saved);
    expect((await money(saved))[1]).toMatchObject({ status: "failed", actual_vnd: 5000 });
    const crashed = await ready();
    const maker = { ...mockVideoMaker({ delayMs: 1 }), render: put };
    await renderVideo({ ...deps(), maker })(crashed);
    expect((await money(crashed))[1]).toMatchObject({ status: "failed", actual_vnd: 10_000 });
  });

  test("BR-11: phim lỗi hoặc đã hủy thì xóa sau 30 ngày kể từ khi tạo", async () => {
    const actor = await teacher();
    const old = await start(actor);
    await cancelVideo(deps())(actor, old);
    const recent = await start(actor);
    await cancelVideo(deps())(actor, recent);
    await rows("update video_jobs set created_at = now() - interval '31 days' where id = $1", [
      old,
    ]);
    await deleteExpired(env.db, localFileStore(dir));
    expect(await job(old)).toBeUndefined();
    expect(await job(recent)).toBeDefined();
  });
});
