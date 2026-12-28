import { listItemsWithoutGuide, listNeeds } from "@piochio/adapters";
import { AREAS, GRADES, SUBJECTS } from "@piochio/contracts";
import { vnDay } from "@piochio/core";
import type { Metadata } from "next";
import { requireMember } from "@/app/viewer";
import { NeedList } from "@/features/team/need-list";
import { formatDate } from "@/mock";
import { server } from "@/server/context";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Nhu cầu của giáo viên" };

const TOPICS: Record<string, string> = { ...SUBJECTS, ...AREAS };

export default async function NeedsPage({
  searchParams,
}: {
  searchParams: Promise<{ cap?: string; mon?: string }>;
}) {
  await requireMember();
  const query = await searchParams;
  const cap = Object.hasOwn(GRADES, query.cap ?? "") ? String(query.cap) : "";
  const mon = Object.hasOwn(TOPICS, query.mon ?? "") ? String(query.mon) : "";
  const { db } = server();
  const needs = (await listNeeds(db, { grade: cap, topic: mon })).map((need) => ({
    id: need.id,
    gradeName: GRADES[need.grade as keyof typeof GRADES],
    topicName: TOPICS[need.subject ?? need.area ?? ""] ?? "",
    text: need.content,
    email: need.email,
    date: formatDate(vnDay(need.createdAt)),
    seen: need.seenAt !== null,
  }));
  return (
    <NeedList grade={cap} topic={mon} needs={needs} noGuide={await listItemsWithoutGuide(db)} />
  );
}
