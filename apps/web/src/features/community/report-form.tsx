"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { REPORT_REASONS, type ReportInput, reportSchema } from "@piochio/contracts";
import { useForm } from "react-hook-form";
import { send as post } from "@/lib/send";
import { Button } from "@/ui/button";
import { showToast } from "@/ui/toast";

export type ReportTarget = { itemId: string } | { commentId: string };

export function ReportForm({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReportInput>({ resolver: zodResolver(reportSchema), defaultValues: { note: "" } });
  const send = async (values: ReportInput) => {
    const sent = await post("POST", "/api/reports", { ...values, ...target });
    if (!sent.ok) return showToast(sent.message);
    onClose();
    showToast("Đã gửi báo cáo. Nhóm sẽ xử lý trong 48 giờ.");
  };
  return (
    <form noValidate onSubmit={handleSubmit(send)}>
      <fieldset className={errors.reason ? "sai" : undefined} style={{ margin: "14px 0" }}>
        <legend className="sr">Lý do</legend>
        {REPORT_REASONS.map((reason) => (
          <label key={reason} className="tich">
            <input type="radio" value={reason} {...register("reason")} />
            <span>{reason}</span>
          </label>
        ))}
        {errors.reason && (
          <p className="loi" role="alert">
            {errors.reason.message}
          </p>
        )}
      </fieldset>
      <label className="o">
        <span>Ghi thêm, nếu cần</span>
        <textarea maxLength={1000} style={{ minHeight: 84 }} {...register("note")} />
      </label>
      <div className="hang" style={{ margin: 0 }}>
        <Button type="submit" aria-busy={isSubmitting} disabled={isSubmitting}>
          Gửi báo cáo
        </Button>
        <Button variant="text" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </form>
  );
}
