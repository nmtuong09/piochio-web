// Nạp dữ liệu mẫu (kế hoạch mục 5). Chỉ chạy với database trên máy này.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { createDb, localFileStore } from "../packages/adapters/src/index.ts";
import {
  SAMPLE_PREFIX,
  type SeedItem,
  type SeedPost,
  seedSample,
} from "../packages/adapters/src/seed/seed.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Thiếu DATABASE_URL, chạy pnpm env:setup");
const host = new URL(url).hostname;
if (process.env.NODE_ENV === "production" || !["127.0.0.1", "localhost"].includes(host)) {
  throw new Error("Dữ liệu mẫu chỉ được nạp vào database trên máy này.");
}

const json = (name: string) => JSON.parse(readFileSync(`apps/web/src/mock/${name}.json`, "utf8"));
type Mock = Record<string, never> & {
  slug: string;
  title: string;
  summary: string;
  description: string[];
  publishedAt: string;
  type: "app" | "material" | "livestream";
  appGroup: "game" | "lab" | "ai_tool" | null;
  toolKey: "lesson" | "exam" | "game-workshop" | "video" | null;
};

// 12 mục Đã đăng theo kế hoạch, đủ các nhóm và bốn cấp, thêm 2 mục mà /dev/man-hinh trỏ tới;
// vài mục Nháp và 1 Đã ẩn.
const PUBLISHED = [
  "dua-thuyen-hang-dang-thuc",
  "ban-be-hinh-khoi",
  "cat-banh-phan-so",
  "vong-quay-goi-so",
  "phong-thi-nghiem-luc",
  "xuong-tro-choi",
  "ke-hoach-bai-day-thcs",
  "soan-de",
  "lam-phim-ngan",
  "phieu-on-toan-8-chuong-1",
  "ke-chuyen-theo-tranh",
  "doi-dau-kien-thuc",
  "cho-ban-an",
  "phong-thi-nghiem-dia-hinh",
];
const OTHER: Record<string, "draft" | "hidden"> = {
  "do-vui-hoa-qua": "draft",
  // Để Nháp cho tới khi giáo viên bộ môn soát nội dung.
  "cau-ca-ghep-van": "draft",
  "the-tu-trai-cay": "draft",
  "xep-hinh-cu": "hidden",
};
const FILES: Record<string, "docx" | "pdf"> = {
  "phieu-on-toan-8-chuong-1": "docx",
  "ke-chuyen-theo-tranh": "pdf",
};

const EXPERIMENTS = {
  "phong-thi-nghiem-luc": [
    {
      slug: "mat-nghieng",
      name: "Mặt nghiêng",
      subject: "ly",
      question: "Buông tay ra thì vật sẽ thế nào?",
      adjustable: "Độ dốc, ma sát, khối lượng",
    },
    {
      slug: "tam-van",
      name: "Tấm ván trên hai gối",
      subject: "ly",
      question: "Đứng lệch một bên thì gối nào đỡ nặng hơn?",
      adjustable: "Vị trí đứng, khối lượng",
    },
    {
      slug: "tha-roi",
      name: "Thả rơi và nảy",
      subject: "ly",
      question: "Lần nảy sau có cao bằng lần trước không?",
      adjustable: "Độ cao thả, độ nảy",
    },
  ],
  "phong-thi-nghiem-dia-hinh": [
    {
      slug: "dai-do-cao",
      name: "Các đai theo độ cao",
      subject: "dia",
      question: "Đi từ chân núi lên đỉnh, thiên nhiên đổi thế nào?",
      adjustable: "Độ tách các đai, cách tô màu",
    },
    {
      slug: "nui-doi",
      name: "Núi đôi",
      subject: "dia",
      question: "Nâng mức cắt lên thì có mấy mảnh núi?",
      adjustable: "Mức cắt, khoảng cao đều",
    },
  ],
} as Record<string, SeedItem["experiments"]>;

/** Mục mẫu chạy bằng game tự dựng: slug của mục → thư mục trong games/. */
const GAMES: Record<string, string> = {
  "dua-thuyen-hang-dang-thuc": "dua-thuyen",
  "ban-be-hinh-khoi": "ban-be-hinh-khoi",
  "vong-quay-goi-so": "vong-quay",
  "cat-banh-phan-so": "cat-banh",
  "cau-ca-ghep-van": "cau-ca",
  "the-tu-trai-cay": "the-tu",
  "phong-thi-nghiem-luc": "phong-thi-nghiem",
};
const games = new Map(
  Object.entries(GAMES).map(([slug, name]) => {
    const build = spawnSync(process.execPath, ["packages/game-kit/build.mjs", name], {
      stdio: "inherit",
    });
    if (build.status !== 0) throw new Error(`Không đóng gói được game ${name}.`);
    return [slug, readFileSync(`games/${name}/dist/${name}.html`)];
  }),
);

const mocks = json("items") as Mock[];
const items: SeedItem[] = [...PUBLISHED, ...Object.keys(OTHER)].map((slug) => {
  const mock = mocks.find((item) => item.slug === slug);
  if (!mock) throw new Error(`Không có mục mẫu ${slug}`);
  const source = mock as Mock & Partial<SeedItem> & { toolKey: Mock["toolKey"] };
  const fileKind = FILES[slug];
  const game = games.get(slug);
  const status = OTHER[slug] ?? "published";
  const callsAi = source.callsAi ?? false;
  return {
    slug,
    type: mock.type,
    appGroup: mock.appGroup,
    aiToolKey: mock.toolKey,
    title: `${SAMPLE_PREFIX}${mock.title}`,
    summary: mock.summary,
    description: mock.description.join("\n\n"),
    grades: source.grades,
    subjects: source.subjects,
    areas: source.areas,
    purposes: source.purposes,
    hasAiContent: source.hasAiContent,
    callsAi,
    aiGatewayConfirmed: callsAi,
    betaSubject: source.betaSubject,
    useCount: source.useCount,
    publishedAt: status === "draft" ? null : new Date(`${mock.publishedAt}T03:00:00Z`),
    status,
    launchKind: game || fileKind ? "file" : "builtin",
    file: game ? { kind: "app_html", html: game } : fileKind ? { kind: fileKind } : undefined,
    experiments: EXPERIMENTS[slug],
  };
});

type MockPost = Omit<SeedPost, "publishedAt"> & { publishedAt: string; status: string };
const posts: SeedPost[] = (json("posts") as MockPost[])
  .filter((post) => post.status === "published")
  .slice(0, 4)
  .map((post) => ({
    slug: post.slug,
    title: `${SAMPLE_PREFIX}${post.title}`.slice(0, 100),
    category: post.category,
    summary: post.summary,
    hasAiContent: post.hasAiContent,
    body: post.body,
    items: post.items,
    publishedAt: new Date(`${post.publishedAt}T03:00:00Z`),
  }));

const db = createDb(url, { max: 2 });
await seedSample(db, localFileStore(resolve(process.env.DATA_DIR || ".data", "files")), {
  items,
  posts,
});
await db.$client.end();
console.info(`Đã nạp ${items.length} mục và ${posts.length} bài mẫu.`);
