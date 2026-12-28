import type { Metadata } from "next";
import { ReviewReject } from "@/features/team/review-reject";
import { reviewKind } from "@/server/publishing";
import { Wrap } from "@/ui/layout";

export const instant = false;

export const metadata: Metadata = {
  title: "Xác nhận người xem lại",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <ReviewReject token={token} kind={await reviewKind(token)} />
      </div>
    </Wrap>
  );
}
