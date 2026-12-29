"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { TextField } from "@/ui/field";
import { showToast } from "@/ui/toast";

export type MemberRow = { email: string; name: string; isAdmin: boolean; signedIn: boolean };
export type DutyRow = { week: string; label: string; email: string };
export type LogRow = { id: string; at: string; by: string; action: string };

async function send(method: string, path: string, body: unknown) {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return undefined;
    const { code, message } = await response.json();
    return code === "INVALID" ? "Email hoặc tên chưa đúng." : (message as string);
  } catch {
    return "Chưa làm được. Kiểm tra mạng rồi thử lại.";
  }
}

export function MemberAdmin({
  members,
  duty,
  log,
}: {
  members: MemberRow[];
  duty: DutyRow[];
  log: LogRow[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string>();
  const [removing, setRemoving] = useState<MemberRow>();
  const [busy, setBusy] = useState(false);

  const run = async (method: string, path: string, body: unknown, done: string) => {
    setBusy(true);
    const failed = await send(method, path, body);
    setBusy(false);
    if (!failed) showToast(done);
    router.refresh();
    return failed;
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const failed = await run("POST", "/api/team/members", { email, name }, "Đã thêm thành viên");
    setProblem(failed);
    if (failed) return;
    setEmail("");
    setName("");
  };

  return (
    <>
      <h1 style={{ marginBottom: 20 }}>Thành viên</h1>
      <form onSubmit={add} noValidate>
        <div className="haicot">
          <TextField
            label="Email Google"
            type="email"
            hint="Ghi đúng từng ký tự như trong tài khoản Google, kể cả dấu chấm."
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextField
            label="Tên hiển thị"
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        {problem && (
          <p className="loi" role="alert">
            {problem}
          </p>
        )}
        <Button type="submit" disabled={busy}>
          Thêm thành viên
        </Button>
      </form>

      <table className="bangdl dl-cuon" style={{ marginTop: 24 }}>
        <thead>
          <tr>
            <th>Tên</th>
            <th>Vai trò</th>
            <th>Đăng nhập</th>
            <th>Việc</th>
          </tr>
        </thead>
        <tbody>
          {members.map((one) => (
            <tr key={one.email}>
              <td data-n="Tên" style={{ overflowWrap: "anywhere" }}>
                <b>{one.name}</b>
                <br />
                <span className="phu nho">{one.email}</span>
              </td>
              <td data-n="Vai trò">{one.isAdmin ? "Quản trị viên" : "Thành viên"}</td>
              <td data-n="Đăng nhập">{one.signedIn ? "Đã vào" : "Chưa lần nào"}</td>
              <td data-n="Việc">
                {one.isAdmin ? (
                  <span className="phu nho">Gỡ quyền bằng lệnh trước</span>
                ) : (
                  <Button
                    variant="text"
                    aria-label={`Gỡ ${one.name}`}
                    onClick={() => setRemoving(one)}
                  >
                    Gỡ
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section style={{ marginTop: 36 }}>
        <h2>Lịch trực báo cáo</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Người trực nhận email khi có báo cáo vi phạm. Tuần chưa phân công thì email gửi về hộp
          chung của nhóm.
        </p>
        <ul className="viec">
          {duty.map((week) => (
            <li key={week.week}>
              <label className="hang giua">
                <b>{week.label}</b>
                <select
                  value={week.email}
                  disabled={busy}
                  onChange={async (event) => {
                    const failed = await run(
                      "PUT",
                      "/api/team/duty",
                      { week: week.week, email: event.target.value },
                      "Đã lưu lịch trực",
                    );
                    if (failed) showToast(failed);
                  }}
                >
                  <option value="">Chưa phân công</option>
                  {members.map((one) => (
                    <option key={one.email} value={one.email}>
                      {one.name}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section style={{ marginTop: 36 }}>
        <h2>Nhật ký thao tác</h2>
        {log.length === 0 ? (
          <p className="phu">Chưa có thao tác nào.</p>
        ) : (
          <ul className="bl" style={{ padding: 0, overflowWrap: "anywhere" }}>
            {log.map((one) => (
              <li key={one.id}>
                {one.action} <span className="phu nho">{`${one.by}, ${one.at}`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog
        open={removing !== undefined}
        onClose={() => setRemoving(undefined)}
        title="Gỡ thành viên này?"
      >
        <p style={{ overflowWrap: "anywhere" }}>
          {removing?.name} ({removing?.email}) mất quyền vào khu của nhóm ngay, và bị bỏ khỏi lịch
          trực. Bài đã đăng vẫn còn.
        </p>
        <div className="hang">
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              const target = removing;
              setRemoving(undefined);
              if (!target) return;
              const failed = await run(
                "DELETE",
                "/api/team/members",
                { email: target.email },
                "Đã gỡ thành viên",
              );
              if (failed) showToast(failed);
            }}
          >
            Gỡ thành viên
          </Button>
          <Button variant="outline" onClick={() => setRemoving(undefined)}>
            Giữ lại
          </Button>
        </div>
      </Dialog>
    </>
  );
}
