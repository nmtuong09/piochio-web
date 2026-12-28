"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { reportDecisionSchema } from "@piochio/contracts";
import { useForm } from "react-hook-form";
import type { Decision } from "@/mock/team";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { TextArea } from "@/ui/field";
import { showToast } from "@/ui/toast";
import { decideReport } from "./store";

export type Pending = { id: number; decision: Decision };

function DecisionForm({ pending, onClose }: { pending: Pending; onClose: () => void }) {
  const form = useForm({
    resolver: zodResolver(reportDecisionSchema),
    mode: "onTouched",
    defaultValues: { reason: "" },
  });
  const submit = form.handleSubmit(({ reason }) => {
    decideReport(pending.id, pending.decision, reason);
    onClose();
    showToast("Đã ghi quyết định");
  });
  return (
    <form onSubmit={submit} noValidate style={{ marginTop: 12 }}>
      <TextArea
        label="Lý do"
        style={{ minHeight: 90 }}
        error={form.formState.errors.reason?.message}
        {...form.register("reason")}
      />
      <div className="hang" style={{ margin: 0 }}>
        <Button type="submit">{pending.decision === "Đã ẩn" ? "Ẩn nội dung" : "Giữ nguyên"}</Button>
        <Button variant="text" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </form>
  );
}

export function DecisionDialog({
  pending,
  onClose,
}: {
  pending: Pending | null;
  onClose: () => void;
}) {
  const title = pending?.decision === "Đã ẩn" ? "Ẩn nội dung này?" : "Giữ nguyên nội dung?";
  return (
    <Dialog open={pending !== null} onClose={onClose} title={title}>
      {pending && <DecisionForm pending={pending} onClose={onClose} />}
    </Dialog>
  );
}
