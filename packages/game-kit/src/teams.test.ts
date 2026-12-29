import { describe, expect, it } from "vitest";
import { record } from "./teams.ts";

describe("bảng xếp hạng", () => {
  it("cộng dồn theo đội, thắng nhiều đứng trên, hòa thì không ai thắng", () => {
    let rows = record([], ["Đội Hổ", "Đội Ong"], [2, 5]);
    expect(rows.map((r) => r.name)).toEqual(["Đội Ong", "Đội Hổ"]);
    rows = record(rows, ["Đội Hổ", "Đội Voi"], [6, 1]);
    rows = record(rows, ["Đội Hổ", "Đội Ong"], [3, 3]);
    expect(rows[0]).toEqual({ name: "Đội Hổ", played: 3, wins: 1, points: 11 });
    expect(rows.find((r) => r.name === "Đội Ong")).toMatchObject({ played: 2, wins: 1, points: 8 });
  });
});
