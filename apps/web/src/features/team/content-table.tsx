import { PUBLISH_STATUSES, type PublishStatus } from "@piochio/contracts";
import Link from "next/link";
import { LinkButton } from "@/ui/button";
import { StatusTag } from "./status-tag";

type Row = {
  slug: string;
  title: string;
  kind: string;
  status: PublishStatus;
  by: string;
  date: string;
};

export function ContentTable({
  base,
  heading,
  create,
  kindHeading,
  rows,
  status,
}: {
  base: "/nhom/muc" | "/nhom/bai" | "/nhom/hoc-lieu";
  heading: string;
  create: string;
  kindHeading: string;
  rows: Row[];
  status: string;
}) {
  const current = status in PUBLISH_STATUSES ? status : "";
  const shown = rows.filter((row) => !current || row.status === current);
  const tabs = [["", "Tất cả"], ...Object.entries(PUBLISH_STATUSES)] as [string, string][];
  return (
    <>
      <div className="hang giua" style={{ marginBottom: 20 }}>
        <h1>{heading}</h1>
        <LinkButton href={`${base}/moi`}>{create}</LinkButton>
      </div>
      <nav className="nut3" aria-label="Lọc trạng thái">
        {tabs.map(([code, label]) => (
          <Link
            key={code}
            href={code ? `${base}?st=${code}` : base}
            aria-current={current === code ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <table className="bangdl">
        <thead>
          <tr>
            <th>Tên</th>
            <th>{kindHeading}</th>
            <th>Trạng thái</th>
            <th>Người đăng</th>
            <th>Ngày sửa</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr key={row.slug}>
              <td>
                <Link className="dam" href={`${base}/${row.slug}`}>
                  {row.title || "Chưa đặt tên"}
                </Link>
              </td>
              <td>{row.kind}</td>
              <td>
                <StatusTag status={row.status} />
              </td>
              <td>{row.by}</td>
              <td>{row.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && <p className="phu">Chưa có gì ở đây.</p>}
    </>
  );
}
