// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { type AccountRow, AccountTable } from "./account-table";

afterEach(cleanup);

const row = (name: string, email: string, role: AccountRow["role"]): AccountRow => ({
  id: email,
  name,
  email,
  role,
  joined: "29/12/2026",
  aiUsed: 1,
  films: 0,
});
const names = () =>
  screen
    .queryAllByRole("row")
    .slice(1)
    .map((one) => one.querySelector("b")?.textContent);

test("tìm không cần dấu theo tên hoặc email, lọc theo vai trò", () => {
  render(
    <AccountTable
      accounts={[
        row("cô Hạnh", "co.hanh@example.com", "teacher"),
        row("thầy Đức", "duc@example.com", "unconfirmed"),
        row("An", "thanhvien1@example.com", "member"),
      ]}
      idleMembers={[]}
      truncated={false}
    />,
  );
  const search = screen.getByLabelText("Tìm theo tên hoặc email");
  const type = (value: string) => fireEvent.change(search, { target: { value } });
  expect(names()).toHaveLength(3);
  type("DUC");
  expect(names()).toEqual(["thầy Đức"]);
  type("co hanh");
  expect(names()).toEqual(["cô Hạnh"]);
  type("co.hanh@");
  expect(names()).toEqual(["cô Hạnh"]);
  type("không có ai");
  expect(names()).toEqual([]);
  expect(screen.getByRole("status").textContent).toContain("0 trên 3");
  type("");
  fireEvent.change(screen.getByLabelText("Vai trò"), { target: { value: "member" } });
  expect(names()).toEqual(["An"]);
});
