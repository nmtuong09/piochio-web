/** Đọc và ghi bộ lọc chợ trên địa chỉ: `?q=&cap=thcs&mon=toan&loai=tro-choi&muc-dich=on&sap=moi&trang=2`. */
import { AREAS, GRADES, PURPOSES, SUBJECTS } from "@piochio/contracts";
import type { Item } from "@/mock";
import { itemKind, KINDS, type Kind } from "./item-view";

export const PAGE_SIZE = 12;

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

/** Bỏ dấu để tìm "phan so" ra "phân số". */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export const isQueryTooShort = (q: string) => q.length > 0 && plain(q).length < 2;

export function filterItems(items: Item[], filters: Filters): Item[] {
  const words = plain(filters.q).length > 1 ? plain(filters.q).split(" ") : [];
  const any = <T>(wanted: string[], has: (code: string) => T) =>
    wanted.length === 0 || wanted.some(has);
  return items
    .filter((item) => {
      const text = plain(`${item.title} ${item.summary}`);
      const topics: string[] = [...item.subjects, ...item.areas];
      return (
        words.every((word) => text.includes(word)) &&
        any(filters.cap, (code) => (item.grades as string[]).includes(code)) &&
        any(filters.mon, (code) => topics.includes(code)) &&
        any(filters.mucDich, (code) => (item.purposes as string[]).includes(code)) &&
        (!filters.loai || itemKind(item) === filters.loai)
      );
    })
    .sort((a, b) =>
      filters.sap === "moi"
        ? b.publishedAt.localeCompare(a.publishedAt)
        : b.useCount - a.useCount || b.publishedAt.localeCompare(a.publishedAt),
    );
}

export function paginate<T>(list: T[], page: number) {
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  return { pages, current, rows: list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE) };
}

/** Chỉ chọn Mầm non thì ẩn Môn; chọn cấp khác thì ẩn Lĩnh vực; không chọn hoặc cả hai thì hiện đủ. */
export function topicGroups(cap: string[]) {
  const preschool = cap.includes("mam-non");
  return {
    showSubjects: !(cap.length === 1 && preschool),
    showAreas: cap.length === 0 || preschool,
  };
}
