/** Mỗi file kiểm thử một database riêng, chép từ database mẫu. */
import { randomUUID } from "node:crypto";
import { inject } from "vitest";
import { createDb } from "../db/client.ts";
import { roleUrl, run } from "./postgres.ts";

export async function testDatabase(template = "mau") {
  const { host, port, containerId } = inject("postgres");
  const name = `t_${randomUUID().replaceAll("-", "")}`;
  await run(
    roleUrl(host, port, "postgres", "postgres"),
    `create database ${name} template ${template}`,
  );
  const url = (role: string) => roleUrl(host, port, role, name);
  const db = createDb(url("piochio_app"), { max: 4 });
  return { name, url, db, containerId, close: () => db.$client.end() };
}
