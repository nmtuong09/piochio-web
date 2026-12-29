import Link from "next/link";
import { FEATURE_GROUPS } from "./system-features";

/** Tính năng, màn hình và công dụng, chia theo người dùng được. */
export function FeatureTable({ off }: { off: string[] }) {
  return (
    <>
      <h1>Tính năng hệ thống</h1>
      <p className="phu" style={{ marginTop: 6 }}>
        Mỗi tính năng nằm ở màn hình nào và dùng để làm gì. Phần trong ngoặc vuông thay đổi theo
        từng mục, từng bài.
      </p>
      {FEATURE_GROUPS.map((group) => (
        <section key={group.title} style={{ marginTop: 36 }}>
          <h2 style={{ marginBottom: 10 }}>{group.title}</h2>
          <table className="bangdl dl-cuon">
            <thead>
              <tr>
                <th style={{ width: "26%" }}>Tính năng</th>
                <th style={{ width: "32%" }}>Màn hình</th>
                <th>Công dụng</th>
              </tr>
            </thead>
            <tbody>
              {group.features.map((feature) => {
                const isOff = feature.toolKey !== undefined && off.includes(feature.toolKey);
                return (
                  <tr key={feature.name}>
                    <td data-n="Tính năng">
                      <b>{feature.name}</b> {isOff && <span className="tt da-an">Đang tắt</span>}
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
                    <td data-n="Công dụng">{feature.use}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
