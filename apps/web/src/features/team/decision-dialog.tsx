"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { reportDecisionSchema } from "@piochio/contracts";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { send } from "@/lib/send";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { TextArea } from "@/ui/field";
import { showToast } from "@/ui/toast";

export type Pending = { id: string; decision: "hidden" | "kept" };

function DecisionForm({ pending, onClose }: { pending: Pending; onClose: () => void }) {
  const form = useForm({
    resolver: zodResolver(reportDecisionSchema),
    mode: "onTouched",
    defaultValues: { reason: "" },
  });
  const router = useRouter();
  const submit = form.handleSubmit(async ({ reason }) => {
    const sent = await send("POST", `/api/team/reports/${pending.id}/decide`, {
      decision: pending.decision,
      reason,
    });
    onClose();
    showToast(sent.ok ? "Đã ghi quyết định" : sent.message);
    router.refresh();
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
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {pending.decision === "hidden" ? "Ẩn nội dung" : "Giữ nguyên"}
        </Button>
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
  const title = pending?.decision === "hidden" ? "Ẩn nội dung này?" : "Giữ nguyên nội dung?";
  return (
    <Dialog open={pending !== null} onClose={onClose} title={title}>
      {pending && <DecisionForm pending={pending} onClose={onClose} />}
    </Dialog>
  );
}
