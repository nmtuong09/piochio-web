import { globSync, readFileSync } from "node:fs";
import process from "node:process";
import { findColorProblems } from "./color-rules.ts";

const files = globSync("{apps/*/src,packages/*/src,games}/**/*.{ts,tsx,css,svg,html}").filter(
  (file) => !/\.test\.tsx?$/.test(file),
);
const problems = files.flatMap((file) =>
  findColorProblems(file, readFileSync(file, "utf8")).map(
    (p) =>
      `${file}:${p.line}  ${p.value}  ${p.reason === "tim" ? "màu tím" : "mã màu ngoài tokens.css và art/"}`,
  ),
);

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.info(`Đã xem ${files.length} file, không có màu lạc.`);
}
