"use client";

import { GRADES } from "@piochio/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { itemsWithGuide } from "./records";
import { markNeedSeen, useTeam } from "./store";

export function NeedList({ grade }: { grade: string }) {
  const router = useRouter();
  const { needs, items } = useTeam();
  const label = (GRADES as Record<string, string>)[grade];
  const shown = needs.filter((need) => !label || need.grade === label);
  const noGuide = items
    .filter(
      (item) =>
        item.status === "published" &&
        item.values.type !== "material" &&
        !item.values.guide &&
        !itemsWithGuide.has(item.slug),
    )
    .slice(0, 4);
  return (
    <>
      <div className="hang giua" style={{ marginBottom: 18 }}>
        <h1>Nhu cầu của giáo viên</h1>
        <label className="hang" style={{ gap: 8 }}>
          <span className="phu">Cấp học</span>
          <select
            style={{ width: "auto" }}
            value={label ? grade : ""}
            onChange={(event) => {
              const cap = event.target.value;
              router.replace(cap ? `/nhom?cap=${cap}` : "/nhom", { scroll: false });
            }}
          >
            <option value="">Tất cả</option>
            {Object.entries(GRADES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="viec">
        {shown.map((need) => (
          <li key={need.id}>
            <div className="hang giua">
              <b>
                {need.grade}, {need.subject}
              </b>
              <span className="phu nho">{need.date}</span>
            </div>
            <p style={{ margin: "8px 0" }}>{need.text}</p>
            <div className="hang giua">
              <span className="phu">
                {need.email ? (
                  <a href={`mailto:${need.email}`}>{need.email}</a>
                ) : (
                  "Không để lại email"
                )}
              </span>
              {need.seen ? (
                <span className="tt published">Đã xem</span>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    markNeedSeen(need.id);
                    showToast("Đã đánh dấu");
                  }}
                >
                  Đánh dấu đã xem
                </Button>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="phu">Chưa có nhu cầu nào ở cấp này.</li>}
      </ul>
      <section style={{ marginTop: 44 }}>
        <h2>Mục chưa có hướng dẫn</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Mục vẫn dùng được, nhưng nên có một bài hoặc video đi kèm.
        </p>
        <ul className="bl" style={{ padding: 0 }}>
          {noGuide.map((item) => (
            <li key={item.slug} className="hang giua">
              <span>{item.values.title}</span>
              <Link href="/nhom/bai/moi">Viết hướng dẫn</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
