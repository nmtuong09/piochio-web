import type { Metadata } from "next";
import { fakeParam } from "@/dev/fake";
import { readPublicEnv } from "@/env";
import { NeedPage } from "@/features/needs/need-page";
import { NeedScene } from "@/features/needs/need-scene";

// Trang đọc địa chỉ và cookie nên chờ server, không đòi điều hướng tức thì.
export const instant = false;

export const metadata: Metadata = { title: "Gửi nhu cầu" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tt?: string | string[] }>;
}) {
  const state = fakeParam((await searchParams).tt);
  const { CONTACT_EMAIL } = readPublicEnv();
  return (
    <NeedPage key={state ?? ""} state={state} scene={<NeedScene />} contactEmail={CONTACT_EMAIL} />
  );
}
