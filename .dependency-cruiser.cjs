// Hướng phụ thuộc: contracts <- core/domain <- core/app <- adapters <- apps (thiết kế kiến trúc mục 3).
const rule = (name, comment, from, to) => ({ name, comment, severity: "error", from, to });

module.exports = {
  forbidden: [
    rule("no-circular", "Không phụ thuộc vòng", {}, { circular: true }),
    rule(
      "no-unresolvable",
      "Import không tìm thấy thì các luật khác bị lọt",
      {},
      {
        couldNotResolve: true,
        // Module ảo do packages/game-kit/build.mjs tạo lúc đóng gói.
        pathNot: "^virtual:",
      },
    ),
    rule(
      "contracts-is-leaf",
      "contracts không import gói khác của repo",
      { path: "^packages/contracts/" },
      { path: "^(apps|services|games)/|^packages/(?!contracts/)" },
    ),
    rule(
      "core-stays-inside",
      "core chỉ import core và contracts",
      { path: "^packages/core/" },
      { path: "^(apps|services|games)/|^packages/(?!core/|contracts/)" },
    ),
    rule(
      "core-no-vendor",
      "core không dùng Next.js, Drizzle hay SDK: chỉ zod",
      { path: "^packages/core/src/", pathNot: "\\.test\\.ts$" },
      {
        dependencyTypes: [
          "npm",
          "npm-bundled",
          "npm-dev",
          "npm-no-pkg",
          "npm-optional",
          "npm-peer",
          "npm-unknown",
          "core",
        ],
        pathNot: "node_modules/zod/",
      },
    ),
    rule(
      "domain-is-pure",
      "domain không gọi lên app, không đụng cổng",
      { path: "^packages/core/src/[^/]+/domain/" },
      { path: "^packages/core/src/[^/]+/(app/|ports)" },
    ),
    rule(
      "core-modules-via-index",
      "module này gọi module kia qua index.ts",
      { path: "^packages/core/src/([^/]+)/" },
      { path: "^packages/core/src/[^/]+/(domain|app|ports)", pathNot: "^packages/core/src/$1/" },
    ),
    rule(
      "adapters-below-apps",
      "adapters không import apps",
      { path: "^packages/adapters/" },
      { path: "^apps/" },
    ),
    rule(
      "apps-are-separate",
      "web và worker không import nhau",
      { path: "^apps/([^/]+)/" },
      { path: "^apps/", pathNot: "^apps/$1/" },
    ),
    rule(
      "features-are-separate",
      "features/a không import features/b",
      { path: "^apps/web/src/features/([^/]+)/" },
      { path: "^apps/web/src/features/", pathNot: "^apps/web/src/features/$1/" },
    ),
    rule(
      "game-kit-is-leaf",
      "khung game không biết gì về trang web và từng game",
      { path: "^packages/game-kit/" },
      { path: "^(apps|services|games)/|^packages/(?!game-kit/)" },
    ),
    rule(
      "games-use-kit-only",
      "game chỉ dùng khung game, không import web, máy chủ hay game khác",
      { path: "^games/([^/]+)/" },
      { path: "^(apps|services)/|^packages/(?!game-kit/)|^games/(?!$1/)" },
    ),
    rule(
      "ui-knows-no-business",
      "ui và art không biết gì về nghiệp vụ",
      { path: "^apps/web/src/(ui|art)/" },
      { path: "^apps/web/src/(features|app)/|^packages/(core|adapters)/" },
    ),
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(\\.next|next-env\\.d\\.ts)" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "apps/web/tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
    },
  },
};
