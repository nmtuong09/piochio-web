import { notFound } from "next/navigation";
import { isProduction } from "@/env";
import { HeaderAccount } from "@/ui/header-account";

const swatches = [
  ["Hành động", "bg-action"],
  ["Mầm non", "bg-mam-non"],
  ["Tiểu học", "bg-tieu-hoc"],
  ["THCS", "bg-thcs"],
  ["THPT", "bg-thpt"],
  ["Trang chung", "bg-shared"],
  ["Nhãn Bản thử", "bg-accent"],
  ["Bảng xanh", "bg-board"],
  ["Lỗi", "bg-danger"],
] as const;

const sample = "Ỗ ỗ, Ữ ữ, Ặ ặ. Phòng thí nghiệm: những bài vẽ kỹ lưỡng, đặt đúng chỗ.";

/** Trang xem thành phần, chỉ có khi chạy trên máy. G1.1 bổ sung đủ. */
export default function UiPage() {
  if (isProduction) notFound();
  return (
    <div className="page-width grid gap-8 py-10">
      <h1>Chữ và màu</h1>
      <div>
        <h2>{sample}</h2>
        <h3 className="mt-2">{sample}</h3>
        <p className="mt-2">{sample}</p>
        <p className="mt-2 font-extrabold">{sample}</p>
        <p className="mt-2 font-hand">{sample}</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {swatches.map(([label, color]) => (
          <li key={color}>
            <div className={`h-14 rounded-control ${color}`} />
            {label}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <HeaderAccount viewer={{ kind: "teacher", name: "Cô Hạnh", creditsLeft: 3 }} />
        <HeaderAccount viewer={{ kind: "member" }} />
      </div>
    </div>
  );
}
