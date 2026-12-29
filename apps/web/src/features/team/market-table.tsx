import type { PublishStatus } from "@piochio/contracts";
import Link from "next/link";
import { StatusTag } from "./status-tag";

export type MarketRow = {
  slug: string;
  title: string;
  summary: string;
  kind: string;
  /** Cấp học và môn, đã thành chữ. */
  audience: string;
  status: PublishStatus;
  /** Công cụ đã đăng nhưng đang tắt nên không hiện trên chợ. */
  off: boolean;
};

const KIND_ORDER = ["Trò chơi", "Thí nghiệm", "Công cụ AI", "Học liệu", "Game livestream"];

/** Mọi mục của chợ theo loại, lấy từ database nên luôn đúng với trang đang chạy. */
export function MarketTable({ rows }: { rows: MarketRow[] }) {
  const shown = (row: MarketRow) => row.status === "published" && !row.off;
  return (
    <section id="tren-cho" style={{ marginTop: 48 }}>
      <h2>Trên chợ đang có gì</h2>
      <p className="phu" style={{ margin: "6px 0 10px" }}>
        Người dùng thấy {rows.filter(shown).length} trên {rows.length} mục. Bản nháp, mục đã ẩn và
        công cụ đang tắt chỉ nhóm mình thấy ở đây. Game livestream nằm ở khu riêng.
      </p>
      {KIND_ORDER.map((kind) => {
        const list = rows
          .filter((row) => row.kind === kind)
          .sort((a, b) => Number(shown(b)) - Number(shown(a)));
        if (list.length === 0) return null;
        return (
          <div key={kind} style={{ marginTop: 24 }}>
            <h3 style={{ marginBottom: 8 }}>
              {kind} ({list.length})
            </h3>
            <table className="bangdl dl-cuon">
              <thead>
                <tr>
                  <th style={{ width: "32%" }}>Tên</th>
                  <th>Nội dung</th>
                  <th style={{ width: "24%" }}>Cấp học, môn</th>
                  <th style={{ width: "13%" }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {list.map((row) => (
                  <tr key={row.slug}>
                    <td data-n="Tên">
                      <Link
                        className="dam"
                        href={`/nhom/${row.kind === "Học liệu" ? "hoc-lieu" : "muc"}/${row.slug}`}
                      >
                        {row.title || "Chưa đặt tên"}
                      </Link>
                    </td>
                    <td data-n="Nội dung">{row.summary || "—"}</td>
                    <td data-n="Cấp học, môn">{row.audience || "—"}</td>
                    <td data-n="Trạng thái">
                      {row.off ? (
                        <span className="tt da-an">Đang tắt</span>
                      ) : (
                        <StatusTag status={row.status} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </section>
  );
}
