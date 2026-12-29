import Link from "next/link";
import { type MarketRow, MarketTable } from "./market-table";
import { FEATURE_GROUPS } from "./system-features";

/** Tính năng, màn hình và việc làm được, chia theo người dùng được; cuối bảng là nội dung chợ. */
export function FeatureTable({ off, market }: { off: string[]; market: MarketRow[] }) {
  return (
    <>
      <h1>Tính năng hệ thống</h1>
      <p className="phu" style={{ marginTop: 6 }}>
        Mỗi tính năng nằm ở màn hình nào, có gì trong đó. Phần trong ngoặc vuông thay đổi theo từng
        mục, từng bài. Xem luôn <a href="#tren-cho">trên chợ đang có gì</a>.
      </p>
      {FEATURE_GROUPS.map((group) => (
        <section key={group.title} style={{ marginTop: 36 }}>
          <h2 style={{ marginBottom: 10 }}>{group.title}</h2>
          <table className="bangdl dl-cuon">
            <thead>
              <tr>
                <th style={{ width: "28%" }}>Tính năng</th>
                <th style={{ width: "24%" }}>Màn hình</th>
                <th>Có gì, làm được gì</th>
              </tr>
            </thead>
            <tbody>
              {group.features.map((feature) => {
                const isOff = feature.toolKey !== undefined && off.includes(feature.toolKey);
                return (
                  <tr key={feature.name}>
                    <td data-n="Tính năng">
                      <b>{feature.name}</b> {isOff && <span className="tt da-an">Đang tắt</span>}
                      <br />
                      <span className="phu">{feature.use}</span>
                    </td>
                    <td data-n="Màn hình" style={{ overflowWrap: "anywhere" }}>
                      {feature.screens.map(({ name, path }) => (
                        <div key={path}>
                          {/* Công cụ có thể chưa đăng hoặc đang tắt nên không gắn link. */}
                          {path.includes("[") || feature.toolKey ? (
                            name
                          ) : (
                            <Link href={path}>{name}</Link>
                          )}
                          <br />
                          <span className="phu nho">{path}</span>
                        </div>
                      ))}
                    </td>
                    <td data-n="Có gì, làm được gì">
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {feature.details.map((detail) => (
                          <li key={detail}>{detail}</li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
      <MarketTable rows={market} />
    </>
  );
}
