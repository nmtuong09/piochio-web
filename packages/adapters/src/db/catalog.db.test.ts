import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import { addItem } from "../test/fixtures.ts";
import {
  findItemBySlug,
  listExperiments,
  listItemExperiments,
  listMarketFacets,
  listMarketItems,
  listPublishedBySlugs,
  listRelatedItems,
  listToolItems,
  type MarketFilter,
} from "./catalog.ts";
import { experiments } from "./schema/index.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
let draftId: string;

const slugs = async (filter: MarketFilter = {}, current = 1, size = 50) =>
  (await listMarketItems(env.db, filter, { current, size })).rows.map((row) => row.slug);

beforeAll(async () => {
  env = await testDatabase();
  const { db } = env;
  await addItem(db, "hang-dang-thuc", {
    title: "Đua thuyền hằng đẳng thức",
    grades: ["thcs"],
    subjects: ["toan"],
    purposes: ["on"],
    useCount: 10,
  });
  await addItem(db, "mam-non", {
    title: "Đếm quả cho bé",
    grades: ["mam-non"],
    areas: ["nhan-thuc"],
    purposes: ["day"],
    useCount: 5,
  });
  await addItem(db, "phan-tram", {
    title: "Ôn 50% và 100%",
    type: "material",
    appGroup: null,
    grades: ["tieu-hoc"],
    subjects: ["toan"],
    purposes: ["on"],
    useCount: 5,
    publishedAt: new Date("2026-12-09T03:00:00Z"),
  });
  const lab = await addItem(db, "luc", {
    appGroup: "lab",
    grades: ["thcs", "thpt"],
    subjects: ["ly"],
    useCount: 1,
  });
  const draft = await addItem(db, "nhap", {
    status: "draft",
    publishedAt: null,
    appGroup: "lab",
    grades: ["thpt"],
    authorName: "Cô Lan",
    sourceLicense: "MIT, tác giả gốc",
    guideUrl: "https://example.com/video",
  });
  draftId = draft.id;
  const row = { question: "Vì sao?", adjustable: "Độ dốc", subject: "ly" };
  await db.insert(experiments).values([
    { ...row, itemId: lab.id, slug: "hai", name: "Hai", position: 2 },
    { ...row, itemId: lab.id, slug: "mot", name: "Một", position: 1, subject: "dia" },
    { ...row, itemId: draft.id, slug: "nhap", name: "Nháp", position: 1 },
  ]);
  await addItem(db, "an", { status: "hidden", useCount: 999 });
  await addItem(db, "live", { type: "livestream", appGroup: null, useCount: 999 });
});
afterAll(() => env.close());

describe("chợ", () => {
  test("FR-CHO-01: nháp, đã ẩn và livestream không lọt ra", async () => {
    expect(await slugs()).toEqual(["hang-dang-thuc", "phan-tram", "mam-non", "luc"]);
  });

  test("FR-CHO-08: bằng lượt thì mục đăng sau đứng trước", async () => {
    const list = await slugs();
    expect(list.indexOf("phan-tram")).toBeLessThan(list.indexOf("mam-non"));
    expect((await slugs({ sap: "moi" }))[0]).toBe("phan-tram");
  });

  test("FR-CHO-02: trong một bộ lọc khớp một, giữa các bộ lọc khớp tất cả", async () => {
    expect(await slugs({ cap: ["mam-non", "thcs"] })).toEqual(["hang-dang-thuc", "mam-non", "luc"]);
    // Môn và lĩnh vực là một bộ lọc.
    expect(await slugs({ mon: ["toan", "nhan-thuc"] })).toEqual([
      "hang-dang-thuc",
      "phan-tram",
      "mam-non",
    ]);
    expect(await slugs({ mon: ["toan"], cap: ["thcs"], mucDich: ["on"] })).toEqual([
      "hang-dang-thuc",
    ]);
    expect(await slugs({ loai: "tro-choi" })).toEqual(["hang-dang-thuc", "mam-non"]);
    expect(await slugs({ loai: "cong-cu" })).toEqual(["luc"]);
    expect(await slugs({ loai: "hoc-lieu" })).toEqual(["phan-tram"]);
  });

  test("FR-CHO-03: không dấu, chữ đ, mọi từ, dưới 2 ký tự, ký tự % và _", async () => {
    expect(await slugs({ q: "hang dang thuc" })).toEqual(["hang-dang-thuc"]);
    expect(await slugs({ q: "  ĐUA   Thuyền " })).toEqual(["hang-dang-thuc"]);
    expect(await slugs({ q: "dem be" })).toEqual(["mam-non"]);
    expect(await slugs({ q: "h" })).toHaveLength(4);
    expect(await slugs({ q: "50%" })).toEqual(["phan-tram"]);
    expect(await slugs({ q: "%%" })).toEqual([]);
    expect(await slugs({ q: "__" })).toEqual([]);
  });

  test("FR-TC-01: số đếm theo cấp học không tính nháp, đã ẩn, livestream", async () => {
    const grades = (await listMarketFacets(env.db)).flatMap((row) => row.grades);
    // "luc" và bản nháp cùng cấp THPT: chỉ đếm một.
    expect(grades.filter((grade) => grade === "thpt")).toHaveLength(1);
  });

  test("FR-CHO-04: chi tiết có tác giả, nguồn và link hướng dẫn", async () => {
    expect(await findItemBySlug(env.db, "nhap")).toMatchObject({
      author: "Cô Lan",
      source: "MIT, tác giả gốc",
      guideUrl: "https://example.com/video",
    });
    expect(await findItemBySlug(env.db, "khong-co")).toBeUndefined();
  });

  test("FR-CC-02: thí nghiệm của mục nháp không lộ, một mục có nhiều môn, đúng thứ tự", async () => {
    const list = await listExperiments(env.db);
    expect(list.map((row) => [row.slug, row.subject])).toEqual([
      ["mot", "dia"],
      ["hai", "ly"],
    ]);
    expect((await listItemExperiments(env.db, draftId)).map((row) => row.slug)).toEqual(["nhap"]);
  });

  test("FR-CC-01, FR-CHO-05: công cụ tắt thì mục của nó ẩn khỏi mọi danh sách", async () => {
    const tool = await addItem(env.db, "soan-bai", {
      appGroup: "ai_tool",
      aiToolKey: "lesson",
      callsAi: true,
      aiGatewayConfirmed: true,
    });
    const listed = async (off: string[]) => [
      (await listMarketItems(env.db, {}, { current: 1, size: 20 }, off)).rows.map((r) => r.slug),
      (await listToolItems(env.db, off)).map((r) => r.slug),
      (await listPublishedBySlugs(env.db, ["soan-bai"], off)).map((r) => r.slug),
    ];
    expect(await listed([])).toEqual(Array(3).fill(expect.arrayContaining(["soan-bai"])));
    for (const list of await listed(["lesson"])) expect(list).not.toContain("soan-bai");
    // Mục không gọi AI không bị ảnh hưởng.
    expect((await listed(["lesson"]))[0]).toContain("phan-tram");
    await env.db.$client.query("delete from items where id = $1", [tool.id]);
  });

  test("phân trang: trang quá lớn thì về trang cuối", async () => {
    const page = await listMarketItems(env.db, {}, { current: 9, size: 3 });
    expect(page).toMatchObject({ total: 4, pages: 2, current: 2 });
    expect(page.rows.map((row) => row.slug)).toEqual(["luc"]);
  });

  test("FR-CHO-07: gợi ý cùng cấp và cùng môn, không gợi ý chính nó", async () => {
    const luc = (await listMarketItems(env.db, { loai: "cong-cu" }, { current: 1, size: 1 }))
      .rows[0];
    if (!luc) throw new Error("thiếu mục");
    const related = await listRelatedItems(env.db, { ...luc, subjects: ["toan"] });
    expect(related.map((row) => row.slug)).toEqual(["hang-dang-thuc"]);
  });
});
