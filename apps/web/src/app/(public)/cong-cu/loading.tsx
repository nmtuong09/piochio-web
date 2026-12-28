import { Wrap } from "@/ui/layout";
import { CardSkeletonGrid } from "@/ui/skeleton";

export default function Loading() {
  return (
    <Wrap>
      <div style={{ paddingTop: 44 }}>
        <CardSkeletonGrid label="Đang tải công cụ" />
      </div>
    </Wrap>
  );
}
