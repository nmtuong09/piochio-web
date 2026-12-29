import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDatabase } from "../test/database.ts";
import {
  addMember,
  assignDuty,
  listAdminLog,
  listDuty,
  listMembers,
  removeMember,
} from "./team.ts";

let env: Awaited<ReturnType<typeof testDatabase>>;
const at = new Date("2026-12-29T03:00:00Z");
const names = async () => (await listMembers(env.db)).map((one) => one.name);

beforeAll(async () => {
  env = await testDatabase();
});
afterAll(() => env.close());

describe("thành viên và lịch trực trên web", () => {
  test("thêm rồi gỡ, email viết thường, trùng thì báo đúng chỗ, có nhật ký", async () => {
    const a = { email: " Moi@Example.com ", name: "[Mẫu] Mới" };
    expect(await addMember(env.db, "Quản trị", a, at)).toBeUndefined();
    expect(await addMember(env.db, "Quản trị", { ...a, name: "khác" }, at)).toBe("EMAIL_TAKEN");
    expect(await addMember(env.db, "Quản trị", { email: "b@example.com", name: a.name }, at)).toBe(
      "NAME_TAKEN",
    );
    expect((await listMembers(env.db)).map((one) => one.email)).toContain("moi@example.com");
    await assignDuty(env.db, "Quản trị", "2027-01-04", "moi@example.com", at);
    expect(await listDuty(env.db, "2027-01-04")).toEqual([
      { weekStart: "2027-01-04", email: "moi@example.com" },
    ]);
    expect(await removeMember(env.db, "Quản trị", "moi@example.com", at)).toBeUndefined();
    expect(await names()).not.toContain(a.name);
    expect(await listDuty(env.db, "2027-01-04")).toEqual([]);
    const actions = (await listAdminLog(env.db)).map((row) => row.action);
    expect(actions).toHaveLength(3);
    expect(actions.join()).toContain("Gỡ thành viên [Mẫu] Mới (moi@example.com)");
  });

  test("không gỡ được quản trị viên, người không có; bỏ phân công", async () => {
    await env.db.$client.query(
      "insert into members (email, name, is_admin) values ('qt@example.com', '[Mẫu] QT', true)",
    );
    expect(await removeMember(env.db, "x", "qt@example.com", at)).toBe("IS_ADMIN");
    expect(await removeMember(env.db, "x", "ma@example.com", at)).toBe("NOT_FOUND");
    expect(await assignDuty(env.db, "x", "2027-01-11", "ma@example.com", at)).toBe("NOT_FOUND");
    await assignDuty(env.db, "x", "2027-01-11", "qt@example.com", at);
    await assignDuty(env.db, "x", "2027-01-11", "", at);
    expect(await listDuty(env.db, "2027-01-11")).toEqual([]);
  });
});
