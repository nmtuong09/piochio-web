import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isProduction } from "@/env";
import screens from "@/mock/screens.json";
import { Wrap } from "@/ui/layout";

// Đầu trang đọc cookie và database nên trang chờ server.
export const instant = false;

export const metadata: Metadata = { title: "Tất cả màn hình" };

export default function ScreensPage() {
  if (isProduction) notFound();
  const total = screens.reduce((sum, group) => sum + group.screens.length, 0);
  return (
    <Wrap>
      <div className="dautrang">
        <h1>Tất cả màn hình</h1>
        <p>
          Bấm một dòng để mở đúng màn hình và đúng vai. {total} màn hình và trạng thái. Trang này
          chỉ để duyệt, không thuộc sản phẩm.
        </p>
      </div>
      <div className="mh">
        {screens.map((group) => (
          <section key={group.group}>
            <h2 style={{ fontSize: 20, marginBottom: 10 }}>{group.group}</h2>
            <ul>
              {group.screens.map((screen) => (
                <li key={screen.label}>
                  {/* Thẻ a thường: đây là route handler đặt cookie, không được tải trước. */}
                  <a href={`/dev/vao?vai=${screen.role}&to=${encodeURIComponent(screen.path)}`}>
                    {screen.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Wrap>
  );
}
