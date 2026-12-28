"use client";

import { AREAS, GRADES, SUBJECTS } from "@piochio/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";
import { seeNeed } from "./item-api";

type Need = {
  id: string;
  grade: string;
  topic: string;
  gradeName: string;
  topicName: string;
  text: string;
  email: string | null;
  date: string;
  seen: boolean;
};

const TOPICS: Record<string, string> = { ...SUBJECTS, ...AREAS };

export function NeedList({
  grade,
  topic,
  needs,
  noGuide,
}: {
  grade: string;
  topic: string;
  needs: Need[];
  /** Mục đã đăng chưa có bài hay video hướng dẫn. */
  noGuide: { slug: string; title: string }[];
}) {
  const router = useRouter();
  const cap = Object.hasOwn(GRADES, grade) ? grade : "";
  const mon = Object.hasOwn(TOPICS, topic) ? topic : "";
  const shown = needs.filter(
    (need) => (!cap || need.grade === cap) && (!mon || need.topic === mon),
  );
  const filter = (name: "cap" | "mon", value: string) => {
    const query = new URLSearchParams(
      Object.entries({ cap, mon, [name]: value }).filter(([, one]) => one),
    ).toString();
    router.replace(query ? `/nhom?${query}` : "/nhom", { scroll: false });
  };
  const see = async (id: string) => {
    const sent = await seeNeed(id);
    if (!sent.ok) return showToast(sent.message);
    router.refresh();
    showToast("Đã đánh dấu");
  };
  return (
    <>
      <div className="hang giua" style={{ marginBottom: 18 }}>
        <h1>Nhu cầu của giáo viên</h1>
        <div className="hang">
          {(
            [
              ["cap", "Cấp học", cap, GRADES],
              ["mon", "Môn", mon, TOPICS],
            ] as const
          ).map(([name, label, value, options]) => (
            <label key={name} className="hang" style={{ gap: 8 }}>
              <span className="phu">{label}</span>
              <select
                style={{ width: "auto" }}
                value={value}
                onChange={(event) => filter(name, event.target.value)}
              >
                <option value="">Tất cả</option>
                {Object.entries(options).map(([code, text]) => (
                  <option key={code} value={code}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <ul className="viec">
        {shown.map((need) => (
          <li key={need.id}>
            <div className="hang giua">
              <b>
                {need.gradeName}, {need.topicName}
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
                <Button variant="outline" onClick={() => see(need.id)}>
                  Đánh dấu đã xem
                </Button>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="phu">Chưa có nhu cầu nào khớp bộ lọc.</li>}
      </ul>
      <section style={{ marginTop: 44 }}>
        <h2>Mục chưa có hướng dẫn</h2>
        <p className="phu" style={{ margin: "6px 0 14px" }}>
          Mục vẫn dùng được, nhưng nên có một bài hoặc video đi kèm.
        </p>
        <ul className="bl" style={{ padding: 0 }}>
          {noGuide.map((item) => (
            <li key={item.slug} className="hang giua">
              <span>{item.title}</span>
              <Link href="/nhom/bai/moi">Viết hướng dẫn</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
