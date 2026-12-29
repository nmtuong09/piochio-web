"use client";

import { plain } from "@piochio/core";
import { useState } from "react";
import { TextField } from "@/ui/field";

const ROLES = {
  admin: "Quản trị viên",
  member: "Thành viên nhóm",
  teacher: "Giáo viên",
  unconfirmed: "Chưa xác nhận",
};
type Role = keyof typeof ROLES;

export type AccountRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  joined: string;
  aiUsed: number;
  films: number;
};

/** Danh sách tài khoản. Tìm ngay trên trang để tên và email không nằm trong địa chỉ hay nhật ký. */
export function AccountTable({
  accounts,
  idleMembers,
  truncated,
}: {
  accounts: AccountRow[];
  /** Thành viên nhóm chưa đăng nhập lần nào. */
  idleMembers: { name: string; email: string }[];
  truncated: boolean;
}) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  // So cả cụm: tách từng chữ thì "co hanh" khớp cả "thanhvien@....com".
  const wanted = plain(query);
  const shown = accounts.filter((one) => {
    const text = plain(`${one.name} ${one.email}`);
    return (!role || one.role === role) && text.includes(wanted);
  });
  return (
    <>
      <h1 style={{ marginBottom: 20 }}>Tài khoản</h1>
      <div className="haicot">
        <TextField
          label="Tìm theo tên hoặc email"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="o">
          <label className="nhan" htmlFor="vai-tro">
            Vai trò
          </label>
          <select id="vai-tro" value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="">Tất cả</option>
            {Object.entries(ROLES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="phu" role="status" style={{ margin: "6px 0 14px" }}>
        {shown.length === accounts.length
          ? `${accounts.length} tài khoản, mới nhất đứng đầu.`
          : `${shown.length} trên ${accounts.length} tài khoản.`}
        {truncated && " Danh sách chỉ gồm các tài khoản mới nhất."}
      </p>
      {shown.length > 0 && (
        <table className="bangdl dl-cuon">
          <thead>
            <tr>
              <th>Tên</th>
              <th>Vai trò</th>
              <th>Ngày đăng ký</th>
              <th>Lượt AI tuần này</th>
              <th>Phim</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((one) => (
              <tr key={one.id}>
                <td data-n="Tên" style={{ overflowWrap: "anywhere" }}>
                  <b>{one.name}</b>
                  <br />
                  <span className="phu nho">{one.email}</span>
                </td>
                <td data-n="Vai trò">{ROLES[one.role]}</td>
                <td data-n="Ngày đăng ký">{one.joined}</td>
                <td data-n="Lượt AI tuần này">{one.aiUsed}</td>
                <td data-n="Phim">{one.films}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="phu nho" style={{ marginTop: 14 }}>
        Phim: số phim đang làm hoặc còn giữ, phim xong được giữ 30 ngày.
      </p>
      {idleMembers.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h2>Thành viên nhóm chưa đăng nhập lần nào</h2>
          <ul className="bl" style={{ padding: 0, overflowWrap: "anywhere" }}>
            {idleMembers.map((one) => (
              <li key={one.email}>
                {one.name} <span className="phu nho">{one.email}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
