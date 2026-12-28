import { PUBLISH_STATUSES, type PublishStatus } from "@piochio/contracts";

export function StatusTag({ status }: { status: PublishStatus }) {
  // "hidden" trùng tên tiện ích ẩn của Tailwind nên dùng lớp "da-an".
  return (
    <span className={`tt ${status === "hidden" ? "da-an" : status}`}>
      {PUBLISH_STATUSES[status]}
    </span>
  );
}
