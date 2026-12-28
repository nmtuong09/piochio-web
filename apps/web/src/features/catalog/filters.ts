/** Đọc và ghi bộ lọc chợ trên địa chỉ: `?q=&cap=thcs&mon=toan&loai=tro-choi&muc-dich=on&sap=moi&trang=2`. */
import { AREAS, GRADES, PURPOSES, SUBJECTS } from "@piochio/contracts";
import { KINDS, type Kind } from "./item-view";

export const PAGE_SIZE = 12;

/** Phần của một mục đủ để đếm ở từng lựa chọn lọc. */
export type Facet = {
  type: string;
  appGroup: string | null;
  grades: string[];
  subjects: string[];
  areas: string[];
  purposes: string[];
};

export type Filters = {
  q: string;
  cap: string[];
  mon: string[];
  loai: Kind | "";
  mucDich: string[];
  sap: "" | "moi";
  trang: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/** Nhận cả `mon=a,b` lẫn `mon=a&mon=b` (biểu mẫu khi không có JavaScript). Mã lạ thì bỏ. */
function codes(value: string | string[] | undefined, known: Record<string, string>): string[] {
  const list = [value ?? []].flat().flatMap((part) => part.split(","));
  return [...new Set(list)].filter((code) => Object.hasOwn(known, code));
}

export function parseFilters(params: SearchParams): Filters {
  const loai = first(params.loai);
  const page = Number.parseInt(first(params.trang), 10);
  return {
    q: first(params.q).trim().slice(0, 80),
    cap: codes(params.cap, GRADES),
    mon: codes(params.mon, { ...SUBJECTS, ...AREAS }),
    loai: Object.hasOwn(KINDS, loai) ? (loai as Kind) : "",
    mucDich: codes(params["muc-dich"], PURPOSES),
    sap: first(params.sap) === "moi" ? "moi" : "",
    trang: Math.max(page || 1, 1),
  };
}

export function marketHref(filters: Partial<Filters>): string {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.cap?.length) query.set("cap", filters.cap.join(","));
  if (filters.mon?.length) query.set("mon", filters.mon.join(","));
  if (filters.loai) query.set("loai", filters.loai);
  if (filters.mucDich?.length) query.set("muc-dich", filters.mucDich.join(","));
  if (filters.sap) query.set("sap", filters.sap);
  if (filters.trang && filters.trang > 1) query.set("trang", String(filters.trang));
  const text = query.toString().replaceAll("%2C", ",");
  return text ? `/cho?${text}` : "/cho";
}

/** Chỉ chọn Mầm non thì ẩn Môn; chọn cấp khác thì ẩn Lĩnh vực; không chọn hoặc cả hai thì hiện đủ. */
export function topicGroups(cap: string[]) {
  const preschool = cap.includes("mam-non");
  return {
    showSubjects: !(cap.length === 1 && preschool),
    showAreas: cap.length === 0 || preschool,
  };
}
