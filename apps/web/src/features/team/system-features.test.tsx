// @vitest-environment jsdom
import { readdirSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { FeatureTable } from "./feature-table";
import { FEATURE_GROUPS } from "./system-features";

afterEach(cleanup);

const listed = FEATURE_GROUPS.flatMap((group) => group.features).flatMap((one) =>
  one.screens.map((screen) => ({ path: screen.path, tool: one.toolKey !== undefined })),
);

test("bảng tính năng có đủ mọi màn hình của trang, không ghi màn hình không có", () => {
  const routes = readdirSync("apps/web/src/app", { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => file.endsWith("page.tsx"))
    .map((file) => `/${file.replace(/\([^)]*\)\//g, "").replace(/\/?page\.tsx$/, "")}`)
    // Trang chỉ để lập trình viên duyệt giao diện.
    .filter((path) => !path.startsWith("/dev/"));
  expect(routes.length).toBeGreaterThan(20);
  const screens = listed.filter((one) => !one.tool).map((one) => one.path);
  expect(screens.sort()).toEqual(routes.sort());
});

test("công cụ đang tắt có nhãn Đang tắt", () => {
  render(<FeatureTable off={["exam"]} market={[]} />);
  const labels = screen.getAllByText("Đang tắt");
  expect(labels).toHaveLength(1);
  expect(labels[0]?.closest("td")?.textContent).toContain("Soạn đề kiểm tra");
});

test("mỗi tính năng ghi rõ có gì, không trùng ý", () => {
  for (const feature of FEATURE_GROUPS.flatMap((group) => group.features)) {
    expect(feature.details.length, feature.name).toBeGreaterThan(1);
    expect(new Set(feature.details).size, feature.name).toBe(feature.details.length);
  }
});

test("nội dung chợ chia theo loại, đếm đúng số mục người dùng thấy", () => {
  const row = { summary: "", audience: "", status: "published" as const, off: false };
  render(
    <FeatureTable
      off={[]}
      market={[
        { ...row, slug: "nhap", title: "Game nháp", kind: "Trò chơi", status: "draft" },
        { ...row, slug: "a", title: "Đua thuyền", kind: "Trò chơi" },
        { ...row, slug: "b", title: "Soạn đề", kind: "Công cụ AI", off: true },
      ]}
    />,
  );
  expect(screen.getByText(/Người dùng thấy 1 trên 3 mục/)).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Trò chơi (2)" })).toBeTruthy();
  const titles = screen.getAllByRole("link", { name: /Game nháp|Đua thuyền/ });
  expect(titles.map((one) => one.textContent)).toEqual(["Đua thuyền", "Game nháp"]);
  expect(screen.getByText("Đang tắt").closest("tr")?.textContent).toContain("Soạn đề");
});
