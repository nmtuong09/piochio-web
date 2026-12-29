import { LinkButton } from "@/ui/button";

const money = (vnd: number) => `${vnd.toLocaleString("vi-VN")}đ`;

/** Các con số chính cho quản trị viên. Chỉ xem, không có nút đổi gì. */
export function Overview({
  accounts,
  weeks,
  spending,
  tools,
}: {
  accounts: { total: number; members: number; confirmed: number };
  /** Tuần này đứng đầu. */
  weeks: { start: string; made: number }[];
  spending: { label: string; spent: number; cap: number }[];
  tools: { name: string; on: boolean }[];
}) {
  return (
    <>
      <div className="hang giua" style={{ marginBottom: 20 }}>
        <h1>Tổng quan</h1>
        <LinkButton href="/nhom/tai-khoan" variant="outline">
          Xem tài khoản
        </LinkButton>
      </div>
      <p>
        Có <b>{accounts.total}</b> tài khoản: {accounts.members} thành viên nhóm,{" "}
        {accounts.confirmed} giáo viên đã xác nhận,{" "}
        {accounts.total - accounts.members - accounts.confirmed} chưa xác nhận.
      </p>

      <section style={{ marginTop: 36 }}>
        <h2>Tài khoản mới theo tuần</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Tài khoản đã xóa không còn trong số này.
        </p>
        <table className="bangdl dl-cuon">
          <thead>
            <tr>
              <th>Tuần từ thứ Hai</th>
              <th>Tài khoản mới</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={week.start}>
                <td data-n="Tuần từ thứ Hai">
                  {week.start}
                  {i === 0 && " (tuần này)"}
                </td>
                <td data-n="Tài khoản mới">{week.made}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: 36 }}>
        <h2>Tiền AI</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Theo số trang tự ghi, gồm cả phần đang giữ cho yêu cầu chưa xong. Chạm trần thì trang tự
          ngừng gọi AI.
        </p>
        <table className="bangdl dl-cuon">
          <thead>
            <tr>
              <th>Khoảng</th>
              <th>Đã dùng</th>
              <th>Trần</th>
            </tr>
          </thead>
          <tbody>
            {spending.map((row) => (
              <tr key={row.label}>
                <td data-n="Khoảng">{row.label}</td>
                <td data-n="Đã dùng">{money(row.spent)}</td>
                <td data-n="Trần">{money(row.cap)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: 36 }}>
        <h2>Công cụ AI</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Người phụ trách máy chủ bật, tắt trong cấu hình.
        </p>
        <ul className="bl" style={{ padding: 0 }}>
          {tools.map((tool) => (
            <li key={tool.name} className="hang giua">
              <span>{tool.name}</span>
              <span className={`tt ${tool.on ? "published" : "da-an"}`}>
                {tool.on ? "Đang bật" : "Đang tắt"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
