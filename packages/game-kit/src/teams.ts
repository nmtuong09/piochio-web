// Chơi hai đội trên một màn hình: chọn tên đội và bảng xếp hạng của buổi chơi.
// Khung game bị khóa nên không lưu được gì; đóng game là bảng xóa.
import { el } from "./dom.ts";

/** Tên chọn sẵn, để không em nào phải gõ tên thật. */
export const TEAM_NAMES = [
  "Đội Rồng",
  "Đội Hổ",
  "Đội Voi",
  "Đội Ong",
  "Đội Cá Heo",
  "Đội Đại Bàng",
];

export interface Row {
  name: string;
  played: number;
  wins: number;
  points: number;
}

/** Ghi kết quả một trận rồi xếp lại: nhiều trận thắng đứng trên, bằng nhau thì xét điểm. */
export function record(
  rows: readonly Row[],
  teams: readonly [string, string],
  points: readonly [number, number],
): Row[] {
  const next = new Map(rows.map((row) => [row.name, { ...row }]));
  teams.forEach((name, i) => {
    const row = next.get(name) ?? { name, played: 0, wins: 0, points: 0 };
    row.played += 1;
    row.points += points[i] as number;
    if ((points[i] as number) > (points[1 - i] as number)) row.wins += 1;
    next.set(name, row);
  });
  return [...next.values()].sort(
    (a, b) => b.wins - a.wins || b.points - a.points || a.name.localeCompare(b.name, "vi"),
  );
}

export function board(rows: readonly Row[]): HTMLElement {
  const line = (cells: string[], tag: "td" | "th") =>
    el("tr", {}, ...cells.map((textContent) => el(tag, { textContent })));
  return el(
    "table",
    { className: "xephang" },
    el("caption", { textContent: "Bảng xếp hạng buổi này" }),
    el("thead", {}, line(["Hạng", "Đội", "Trận", "Thắng", "Điểm"], "th")),
    el(
      "tbody",
      {},
      ...rows.map((row, i) =>
        line(
          [String(i + 1), row.name, String(row.played), String(row.wins), String(row.points)],
          "td",
        ),
      ),
    ),
  );
}

/** Hai ô chọn tên đội; hai đội không trùng tên. */
export function teamPicker(teams: [string, string], onChange: () => void): HTMLElement {
  const select = (i: 0 | 1) => {
    const box = el(
      "select",
      {},
      ...TEAM_NAMES.map((name) => el("option", { value: name, textContent: name })),
    );
    box.value = teams[i];
    box.setAttribute("aria-label", `Tên đội ${i + 1}`);
    box.onchange = () => {
      const other = (1 - i) as 0 | 1;
      // Chọn trùng đội bên kia thì hai đội đổi tên cho nhau.
      if (box.value === teams[other]) teams[other] = teams[i];
      teams[i] = box.value;
      onChange();
    };
    return box;
  };
  return el("div", { className: "doi" }, select(0), el("b", { textContent: "đấu" }), select(1));
}
