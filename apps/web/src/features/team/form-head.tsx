import type { PublishStatus } from "@piochio/contracts";
import type { ReactNode } from "react";
import { Breadcrumb } from "@/ui/layout";
import { StatusTag } from "./status-tag";

export function FormHead({
  list,
  current,
  heading,
  status,
  children,
}: {
  list: { label: string; href: string };
  current: string;
  heading: string;
  /** Bản mới thì chưa hiện trạng thái. */
  status?: PublishStatus;
  children?: ReactNode;
}) {
  return (
    <>
      <Breadcrumb trail={[list, { label: current }]} />
      <div className="hang" style={{ margin: "8px 0 6px" }}>
        <h1>{heading}</h1>
        {status && <StatusTag status={status} />}
        {children}
      </div>
    </>
  );
}
