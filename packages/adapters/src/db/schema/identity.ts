/** Tài khoản (Better Auth, đã đổi tên bảng), thành viên nhóm, lịch trực. */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, id, time } from "./common.ts";

export const users = pgTable(
  "users",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    termsVersion: text().notNull(),
    termsAcceptedAt: time().notNull(),
    teacherConfirmedAt: time(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    unique("users_email_key").on(t.email),
    check("users_email_check", sql`${t.email} = lower(${t.email})`),
    // BR-11: không lưu ảnh đại diện.
    check("users_image_check", sql`${t.image} is null`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid().notNull(),
    token: text().notNull(),
    expiresAt: time().notNull(),
    ipAddress: text(),
    userAgent: text(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "sessions_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    unique("sessions_token_key").on(t.token),
    check("sessions_ip_address_check", sql`${t.ipAddress} is null`),
    check("sessions_user_agent_check", sql`${t.userAgent} is null`),
    index("sessions_user_idx").on(t.userId),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    userId: uuid().notNull(),
    providerId: text().notNull(),
    accountId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: time(),
    refreshTokenExpiresAt: time(),
    scope: text(),
    password: text(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "accounts_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [users.id],
    }).onDelete("cascade"),
    check("accounts_access_token_check", sql`${t.accessToken} is null`),
    check("accounts_refresh_token_check", sql`${t.refreshToken} is null`),
    check("accounts_id_token_check", sql`${t.idToken} is null`),
    check("accounts_password_check", sql`${t.password} is null`),
    unique("accounts_provider_id_account_id_key").on(t.providerId, t.accountId),
    index("accounts_user_idx").on(t.userId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: time().notNull(),
    createdAt: createdAt(),
    updatedAt: createdAt(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

export const members = pgTable(
  "members",
  {
    email: text().primaryKey(),
    name: text().notNull(),
    createdAt: createdAt(),
    // Thêm so với bản thiết kế: xem được khu Quản trị. Chỉ đặt bằng `pnpm admin:set`.
    isAdmin: boolean().notNull().default(false),
  },
  (t) => [
    unique("members_name_key").on(t.name),
    check("members_email_check", sql`${t.email} = lower(${t.email})`),
  ],
);

export const dutyWeeks = pgTable(
  "duty_weeks",
  {
    weekStart: date().primaryKey(),
    memberEmail: text().notNull(),
  },
  (t) => [
    check("duty_weeks_week_start_check", sql`extract(isodow from ${t.weekStart}) = 1`),
    foreignKey({
      name: "duty_weeks_member_email_fkey",
      columns: [t.memberEmail],
      foreignColumns: [members.email],
    }).onUpdate("cascade"),
  ],
);
