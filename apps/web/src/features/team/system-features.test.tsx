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
  render(<FeatureTable off={["exam"]} />);
  const labels = screen.getAllByText("Đang tắt");
  expect(labels).toHaveLength(1);
  expect(labels[0]?.closest("td")?.textContent).toContain("Soạn đề kiểm tra");
});
