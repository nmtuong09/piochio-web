// Tạo mục Nháp cho bốn công cụ AI trên máy chủ mới: pnpm tool:add
// Chữ lấy từ bản mẫu đã duyệt. Chạy lại không tạo trùng.
import { readFileSync } from "node:fs";
import process from "node:process";
import { addToolItems, createDb, type ToolItem } from "../packages/adapters/src/index.ts";

type Mock = Omit<ToolItem, "description" | "aiToolKey"> & {
  toolKey: ToolItem["aiToolKey"] | null;
  description: string[];
};
const mocks = JSON.parse(readFileSync("apps/web/src/mock/items.json", "utf8")) as Mock[];
const tools = mocks.flatMap((mock): ToolItem[] =>
  mock.toolKey
    ? [
        {
          aiToolKey: mock.toolKey,
          slug: mock.slug,
          title: mock.title,
          summary: mock.summary,
          description: mock.description.join("\n\n"),
          grades: mock.grades,
          subjects: mock.subjects,
          areas: mock.areas,
          purposes: mock.purposes,
          betaSubject: mock.betaSubject,
        },
      ]
    : [],
);

const db = createDb(process.env.DATABASE_URL ?? "", { max: 1 });
try {
  const added = await addToolItems(db, tools);
  console.info(
    added.length
      ? `Đã thêm mục Nháp: ${added.join(", ")}. Vào /nhom để thêm ảnh và đăng.`
      : "Bốn công cụ đã có mục, không thêm gì.",
  );
} finally {
  await db.$client.end();
}
