/**
 * G11.1: bật tắt từng công tắc công cụ AI trên bản build production (kế hoạch 9, FR-CC-01).
 * Cần `pnpm build`, `pnpm db:seed` và `pnpm dev` (để lấy phiên đăng nhập mẫu, vì bản production
 * không có đăng nhập giả). Chạy: `pnpm verify:g11`.
 */
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { createDb, localFileStore, signPreviewToken } from "../packages/adapters/src/index.ts";
import { REPORT_REASONS } from "../packages/contracts/src/index.ts";

const PORT = 3100;
const APP = `http://localhost:${PORT}`;
const LOGIN = process.env.LOGIN_ORIGIN ?? "http://localhost:3000";
const WEB = resolve("apps/web");
const next = createRequire(join(WEB, "package.json")).resolve("next/dist/bin/next");

const TOOLS = [
  { flag: "LESSON_PLANNER", slug: "ke-hoach-bai-day-thcs" },
  { flag: "EXAM_BUILDER", slug: "soan-de" },
  { flag: "GAME_WORKSHOP", slug: "xuong-tro-choi" },
  { flag: "VIDEO_MAKER", slug: "lam-phim-ngan" },
] as const;
type Flag = (typeof TOOLS)[number]["flag"];
const ALL = TOOLS.map((tool) => tool.flag);
const STATES: [string, Flag[]][] = [
  ["bật cả bốn", ALL],
  ["tắt cả bốn", []],
  ...ALL.map((off): [string, Flag[]] => [`tắt ${off}`, ALL.filter((flag) => flag !== off)]),
];

const login = await fetch(`${LOGIN}/dev/vao?vai=gv&to=/`, { redirect: "manual" });
const cookie = login.headers
  .getSetCookie()
  .map((line) => line.split(";")[0])
  .join("; ");
if (!cookie) throw new Error(`Không lấy được phiên đăng nhập mẫu ở ${LOGIN}.`);

// Một phim đã xong của tài khoản mẫu, để các đường dẫn phim có thứ thật mà trả về khi đang bật.
const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
const sql = (text: string, values: unknown[] = []) => db.$client.query(text, values);
const session = (await (
  await fetch(`${LOGIN}/api/auth/get-session`, { headers: { Cookie: cookie } })
).json()) as { user: { id: string } };
const store = localFileStore(resolve(process.env.DATA_DIR || ".data", "files"));
const fileIds: string[] = [];
const keys: string[] = [];
for (const [kind, mime] of [
  ["video", "video/mp4"],
  ["subtitle", "text/vtt"],
] as const) {
  const bytes = Buffer.from(`thu-g11 ${kind} ${randomUUID()}`);
  const key = `thu-g11/${randomUUID()}`;
  await store.put(key, bytes);
  keys.push(key);
  const row = await sql(
    `insert into files (storage_key, kind, original_name, mime, size_bytes, sha256)
     values ($1, $2, 'thu', $3, $4, $5) returning id`,
    [key, kind, mime, bytes.length, createHash("sha256").update(bytes).digest("hex")],
  );
  fileIds.push(row.rows[0].id);
}
const filmId: string = (
  await sql(
    `insert into video_jobs (user_id, title, brief, options, status, week_start,
       output_file_id, subtitle_file_id, expires_at)
     values ($1, '[Thử G11]', 'thử', '{}', 'done', '2000-01-03', $2, $3, now() + interval '1 day')
     returning id`,
    [session.user.id, ...fileIds],
  )
).rows[0].id;
const signed = () =>
  `/api/video-files/${signPreviewToken(process.env.PREVIEW_SECRET ?? "", fileIds[0] ?? "", new Date())}`;
const toolItems = new Map<string, string>(
  (await sql("select slug, id from items where ai_tool_key is not null")).rows.map((row) => [
    row.slug,
    row.id,
  ]),
);

const doc = { title: "Thử", subject: "Toán", grade: "8", periods: "1" };
const lessonDoc = { ...doc, goals: [], equipment: "", activities: [] };
const examDoc = {
  heading: "ĐỀ",
  scope: "Thử",
  subject: "Toán",
  grade: "8",
  level: "Cân bằng",
  choices: [],
  essays: [],
};
const film = {
  ten: "Thử",
  nd: "Một đoạn",
  kieu: "giay",
  khung: "",
  dai: "",
  giong: "",
  duyet: true,
};
const uuid = "00000000-0000-4000-8000-000000000000";

let failed = 0;
function expect(state: string, what: string, ok: boolean, got: string | number) {
  if (ok) return;
  failed += 1;
  console.info(`HỎNG  [${state}] ${what}: ${got}`);
}
const get = async (path: string, headers: Record<string, string> = {}) => {
  const response = await fetch(APP + path, { headers, redirect: "manual" });
  return { status: response.status, text: await response.text() };
};
const post = async (path: string, body: unknown, method = "POST") =>
  (
    await fetch(APP + path, {
      method,
      headers: { "Content-Type": "application/json", Origin: APP, Cookie: cookie },
      body: JSON.stringify(body),
    })
  ).status;

async function check(state: string, on: Flag[]) {
  const is = (flag: Flag) => on.includes(flag);
  const [hub, home, market, sitemap, account] = await Promise.all([
    get("/cong-cu"),
    get("/"),
    get("/cho"),
    get("/sitemap.xml"),
    get("/tai-khoan", { Cookie: cookie }),
  ]);
  // Phòng thí nghiệm còn nên trang Công cụ AI vẫn mở, kể cả khi tắt hết.
  expect(state, "/cong-cu", hub.status === 200, hub.status);
  const menu = /<nav id="menu"[\s\S]*?<\/nav>/.exec(home.text)?.[0] ?? "";
  expect(state, "menu Công cụ AI", menu.includes('href="/cong-cu"'), "không thấy");
  for (const { flag, slug } of TOOLS) {
    const link = `/cho/${slug}`;
    expect(state, `thẻ ${slug} ở /cong-cu`, hub.text.includes(`"${link}"`) === is(flag), "sai");
    expect(state, `${slug} trong sitemap`, sitemap.text.includes(link) === is(flag), "sai");
    if (!is(flag)) {
      for (const [name, page] of [
        ["/", home],
        ["/cho", market],
        ["/tai-khoan", account],
      ] as const) {
        expect(state, `${slug} còn hiện ở ${name}`, !page.text.includes(link), "còn link");
      }
    }
    for (const path of [link, `${link}/mo`]) {
      const { status } = await get(path, { Cookie: cookie });
      expect(state, path, is(flag) ? status === 200 : status === 404, status);
    }
  }

  // API chung của mục: tắt thì 404, bật thì chạy tới bước kiểm dữ liệu (422).
  for (const { flag, slug } of TOOLS) {
    const id = toolItems.get(slug) ?? "";
    const rating = await post(`/api/items/${id}/rating`, {}, "PUT");
    expect(state, `chấm sao ${slug}`, rating === (is(flag) ? 422 : 404), rating);
    if (is(flag)) continue;
    const used = await post(`/api/items/${id}/use`, {});
    expect(state, `tính lượt ${slug}`, used === 404, used);
    const report = await post("/api/reports", { itemId: id, reason: REPORT_REASONS[0], note: "" });
    expect(state, `báo cáo ${slug}`, report === 404, report);
  }

  const paths = [`/api/video-jobs/${filmId}`, `/api/video-jobs/${filmId}/file`, signed()];
  for (const path of paths) {
    const { status } = await get(path, { Cookie: cookie });
    const name = path.startsWith("/api/video-files") ? "link phim đã ký" : path;
    expect(state, name, status === (is("VIDEO_MAKER") ? 200 : 404), status);
  }

  const films = account.text.includes("Phim của thầy cô");
  expect(state, "danh sách phim ở /tai-khoan", films === is("VIDEO_MAKER"), String(films));

  for (const [flag, path, body] of [
    ["LESSON_PLANNER", "/api/lesson-plan/docx", lessonDoc],
    ["EXAM_BUILDER", "/api/exam/docx", examDoc],
  ] as const) {
    const status = await post(path, body);
    expect(state, path, status === (is(flag) ? 200 : 404), status);
  }
  // Đã tắt thì khách và thân yêu cầu sai cũng nhận 404, không phải 401 hay 422.
  for (const [flag, path] of [
    ["LESSON_PLANNER", "/api/lesson-plan/docx"],
    ["EXAM_BUILDER", "/api/exam/docx"],
    ["VIDEO_MAKER", "/api/video-jobs"],
  ] as const) {
    if (is(flag)) continue;
    const headers = { "Content-Type": "application/json", Origin: APP };
    const { status } = await fetch(APP + path, { method: "POST", headers, body: "{}" });
    expect(state, `${path}, khách`, status === 404, status);
  }
  // Chỉ gọi khi đã tắt: đang bật thì các lệnh này tốn lượt thật.
  for (const [flag, toolKey] of [
    ["LESSON_PLANNER", "lesson"],
    ["EXAM_BUILDER", "exam"],
  ] as const) {
    if (is(flag)) continue;
    const input =
      toolKey === "lesson"
        ? { mon: "toan", lop: "8", sach: "Cánh Diều", tiet: "1", ten: "Thử", nd: "" }
        : { mon: "toan", lop: "8", loai: "15 phút", pv: "x", tn: "1", tl: "0", muc: "vua", nd: "" };
    const status = await post("/api/ai/generate", { toolKey, input, idempotencyKey: uuid });
    expect(state, `/api/ai/generate ${toolKey}`, status === 404, status);
  }
  if (!is("VIDEO_MAKER")) {
    for (const [path, body] of [
      ["/api/video-jobs", film],
      [
        `/api/video-jobs/${filmId}/approve`,
        { scenes: [{ name: "Mở", text: "Cảnh", time: "0-5" }] },
      ],
      [`/api/video-jobs/${filmId}/revise`, { t: "sửa" }],
      [`/api/video-jobs/${filmId}/cancel`, {}],
    ] as const) {
      const status = await post(path, body);
      expect(state, path, status === 404, status);
    }
  }
}

try {
  for (const [state, on] of STATES) {
    const server = spawn(process.execPath, [next, "start", "-p", String(PORT)], {
      cwd: WEB,
      env: {
        ...process.env,
        NODE_ENV: "production",
        APP_ORIGIN: APP,
        DEV_LOGIN: "false",
        ...Object.fromEntries(ALL.map((flag) => [flag, String(on.includes(flag))])),
      },
      stdio: ["ignore", "ignore", "inherit"],
    });
    try {
      for (let i = 0; ; i += 1) {
        if (i > 60 || server.exitCode !== null) throw new Error(`Server không lên ở cổng ${PORT}.`);
        if (await fetch(`${APP}/robots.txt`).catch(() => null)) break;
        await sleep(500);
      }
      const before = failed;
      await check(state, on);
      console.info(`${failed === before ? "đạt " : "HỎNG"}  ${state}`);
    } finally {
      server.kill();
      await new Promise((done) => (server.exitCode === null ? server.once("exit", done) : done(0)));
    }
  }
} finally {
  await sql("delete from video_jobs where id = $1", [filmId]);
  await sql("delete from files where id = any($1)", [fileIds]);
  for (const key of keys) await store.delete(key);
  await db.$client.end();
}
process.exit(failed ? 1 : 0);
