"use client";

import { POST_CATEGORIES, PUBLISH_STATUSES, type PublishStatus } from "@piochio/contracts";
import Link from "next/link";
import { LinkButton } from "@/ui/button";
import { kindName } from "./kind-name";
import { StatusTag } from "./status-tag";
import { useTeam } from "./store";

type Row = {
  slug: string;
  title: string;
  kind: string;
  status: PublishStatus;
  by: string;
  date: string;
};

function ContentTable({
  base,
  heading,
  create,
  kindHeading,
  rows,
  status,
}: {
  base: "/nhom/muc" | "/nhom/bai";
  heading: string;
  create: string;
  kindHeading: string;
  rows: Row[];
  status: string;
}) {
  const current = status in PUBLISH_STATUSES ? status : "";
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
          {rows
            .filter((row) => !current || row.status === current)
            .map((row) => (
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
    </>
  );
}

export function ItemList({ status }: { status: string }) {
  const rows = useTeam().items.map((item) => ({
    ...item,
    title: item.values.title,
    kind: kindName(item.values),
  }));
  return (
    <ContentTable
      base="/nhom/muc"
      heading="Mục trên chợ"
      create="Tạo mục mới"
      kindHeading="Loại"
      rows={rows}
      status={status}
    />
  );
}

export function PostList({ status }: { status: string }) {
  const rows = useTeam().posts.map((post) => ({
    ...post,
    title: post.values.title,
    kind: POST_CATEGORIES[post.values.category],
  }));
  return (
    <ContentTable
      base="/nhom/bai"
      heading="Bài blog"
      create="Viết bài"
      kindHeading="Chuyên mục"
      rows={rows}
      status={status}
    />
  );
}
