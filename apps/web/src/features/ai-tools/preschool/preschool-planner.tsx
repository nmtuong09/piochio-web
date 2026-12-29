"use client";

import { AREAS, type PreschoolDoc } from "@piochio/contracts";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "../../../art/icon";
import { Button } from "../../../ui/button";
import { showToast } from "../../../ui/toast";
import { downloadWord } from "../download-word";
import { Editable } from "../editable";
import { saveDocument } from "../save-document";
import { useLeaveGuard } from "../use-leave-guard";

const AGES = ["3 đến 4 tuổi", "4 đến 5 tuổi", "5 đến 6 tuổi"];
const AREA_NAMES: string[] = Object.values(AREAS);
const EMPTY: PreschoolDoc = {
  title: "",
  area: AREA_NAMES[0] ?? "",
  age: AGES[0] ?? "",
  minutes: "20",
  knowledge: "",
  skills: "",
  attitude: "",
  preparation: "",
  opening: "",
  main: "",
  closing: "",
};

type Text = "knowledge" | "skills" | "attitude" | "preparation" | "opening" | "main" | "closing";
const PARTS: { title: string; fields: [Text, string][] }[] = [
  {
    title: "I. Mục đích, yêu cầu",
    fields: [
      ["knowledge", "1. Kiến thức"],
      ["skills", "2. Kỹ năng"],
      ["attitude", "3. Thái độ"],
    ],
  },
  { title: "II. Chuẩn bị", fields: [["preparation", "Đồ dùng của cô và trẻ"]] },
  {
    title: "III. Tiến hành",
    fields: [
      ["opening", "1. Gây hứng thú"],
      ["main", "2. Hoạt động trọng tâm"],
      ["closing", "3. Kết thúc"],
    ],
  },
];

/** Khung trống để tự soạn: gõ, tải Word, lưu vào Bài của tôi. Chưa có AI. */
export function PreschoolPlanner({
  saved,
  guest,
}: {
  saved?: { id: string; content: PreschoolDoc } | undefined;
  guest: boolean;
}) {
  const [plan, setPlan] = useState(saved?.content ?? EMPTY);
  const [id, setId] = useState(saved?.id);
  const [stored, setStored] = useState(saved?.content ?? EMPTY);
  const [downloaded, setDownloaded] = useState<PreschoolDoc>();
  const [busy, setBusy] = useState(false);
  const guard = useLeaveGuard(plan !== stored && plan !== downloaded);
  const change = (patch: Partial<PreschoolDoc>) => setPlan((now) => ({ ...now, ...patch }));
  const pick = (key: "area" | "age", label: string, options: string[]) => (
    <label>
      {label}{" "}
      <select value={plan[key]} onChange={(event) => change({ [key]: event.target.value })}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="gan">
      <div>
        <h1 tabIndex={-1}>Kế hoạch hoạt động mầm non</h1>
        <p className="phu" style={{ margin: "10px 0 22px" }}>
          Thầy cô tự soạn trên khung trống. Trang chưa có AI cho phần này.
        </p>
        <div className="hang" style={{ marginBottom: 18 }}>
          {pick("area", "Lĩnh vực", AREA_NAMES)}
          {pick("age", "Độ tuổi", AGES)}
          <label>
            Số phút{" "}
            <input
              type="number"
              min={5}
              max={60}
              style={{ width: "6em" }}
              value={plan.minutes}
              onChange={(event) => change({ minutes: event.target.value })}
            />
          </label>
        </div>
        <div className="giaoan">
          <Editable
            as="h2"
            label="Tên hoạt động"
            value={plan.title}
            onChange={(title) => change({ title })}
          />
          {PARTS.map((part) => (
            <section key={part.title}>
              <h2>{part.title}</h2>
              {part.fields.map(([key, label]) => (
                <div key={key}>
                  <h3>{label}</h3>
                  <Editable
                    label={label}
                    value={plan[key]}
                    onChange={(text) => change({ [key]: text })}
                  />
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
      <div>
        <div className="luot">
          {guest ? (
            <>
              <p style={{ marginBottom: 12 }}>Đăng nhập để tải file Word và lưu bài.</p>
              <Link href="/dang-nhap?quay=%2Fsoan-mam-non">Đăng nhập</Link>
            </>
          ) : (
            <>
              <Button
                size="large"
                wide
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const problem = await downloadWord("/api/preschool-plan/docx", plan);
                  setBusy(false);
                  if (problem) showToast(problem);
                  else setDownloaded(plan);
                }}
              >
                <Icon name="tai" />
                Tải file Word
              </Button>
              <div style={{ height: 12 }} />
              <Button
                variant="outline"
                wide
                disabled={busy || (id !== undefined && plan === stored)}
                onClick={async () => {
                  setBusy(true);
                  const result = await saveDocument("preschool", plan, id);
                  setBusy(false);
                  if ("problem" in result) return showToast(result.problem);
                  setId(result.id);
                  setStored(plan);
                  history.replaceState(null, "", `${location.pathname}?bai=${result.id}`);
                  showToast("Đã lưu vào Bài của tôi");
                }}
              >
                {id === undefined
                  ? "Lưu vào Bài của tôi"
                  : plan === stored
                    ? "Đã lưu"
                    : "Lưu thay đổi"}
              </Button>
              <p className="nho" style={{ marginTop: 10 }}>
                <Link href="/bai-cua-toi">Xem Bài của tôi</Link>
              </p>
            </>
          )}
        </div>
      </div>
      {guard}
    </div>
  );
}
