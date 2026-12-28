import { AREAS, GRADES, type Grade, gradeTheme, PURPOSES, SUBJECTS } from "@piochio/contracts";
import { isQueryTooShort } from "@piochio/core";
import Link from "next/link";
import { Audience, GradeFace, GradeFriends } from "@/art/figures";
import { Icon } from "@/art/icon";
import type { Item } from "@/data/types";
import { Button } from "@/ui/button";
import { Wrap } from "@/ui/layout";
import { FilterPanel } from "./filter-panel";
import { FilterScope } from "./filter-scope";
import { type Facet, type Filters, marketHref } from "./filters";
import { itemKind, KINDS } from "./item-view";
import { type ListState, MarketResults } from "./market-results";

function chosenTags(filters: Filters) {
  const tags: { label: string; without: Partial<Filters> }[] = [];
  const add = (key: "cap" | "mon" | "mucDich", labels: Record<string, string>) => {
    for (const code of filters[key]) {
      const rest = filters[key].filter((other) => other !== code);
      tags.push({ label: labels[code] ?? code, without: { ...filters, [key]: rest, trang: 1 } });
    }
  };
  add("cap", GRADES);
  add("mon", { ...SUBJECTS, ...AREAS });
  if (filters.loai) {
    tags.push({ label: KINDS[filters.loai], without: { ...filters, loai: "", trang: 1 } });
  }
  add("mucDich", PURPOSES);
  return tags;
}

export function MarketView({
  rows,
  total,
  pages,
  current,
  facets,
  filters,
  state,
}: {
  rows: Item[];
  total: number;
  pages: number;
  current: number;
  facets: Facet[];
  filters: Filters;
  state: ListState;
}) {
  const only = filters.cap.length === 1 ? (filters.cap[0] as Grade) : null;
  const tags = chosenTags(filters);
  const kinds = [
    { code: "" as const, label: "Tất cả", total: facets.length },
    ...Object.entries(KINDS).map(([code, label]) => ({
      code: code as keyof typeof KINDS,
      label,
      total: facets.filter((item) => itemKind(item) === code).length,
    })),
  ].filter((kind) => kind.total > 0);
  const grades = (Object.keys(GRADES) as Grade[])
    .map((code) => ({ code, total: facets.filter((item) => item.grades.includes(code)).length }))
    .filter((grade) => grade.total > 0);

  return (
    <FilterScope href={marketHref(filters)}>
      <form id="loc-form" action="/cho" method="get">
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        {filters.loai && <input type="hidden" name="loai" value={filters.loai} />}
      </form>
      <div className={`bangmau ${only ? gradeTheme([only]) : "lv"}`}>
        <Wrap>
          <div className="dautrang">
            <h1>{only ? `Chợ cho ${GRADES[only]}` : "Chợ ứng dụng và học liệu"}</h1>
            <p>Do nhóm Piochio làm và chọn, đã có người khác xem lại.</p>
          </div>
          {only ? <GradeFriends grade={only} /> : <Audience who="hs" />}
        </Wrap>
      </div>
      <Wrap>
        <nav className="loaicho" aria-label="Loại">
          {kinds.map((kind) => (
            <Link
              key={kind.code}
              href={marketHref({ ...filters, loai: kind.code, trang: 1 })}
              aria-current={filters.loai === kind.code ? "page" : undefined}
            >
              {kind.label}
              <small>{kind.total}</small>
            </Link>
          ))}
        </nav>
        <fieldset className="chocap">
          <legend className="sr">Cấp học</legend>
          {grades.map(({ code, total }) => (
            <label key={code} className={gradeTheme([code])}>
              <input
                type="checkbox"
                form="loc-form"
                name="cap"
                value={code}
                defaultChecked={filters.cap.includes(code)}
              />
              <GradeFace grade={code} />
              <span>
                {GRADES[code]}
                <small>{total} mục</small>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="cho">
          <FilterPanel facets={facets} filters={filters} found={total} />
          <div>
            <search>
              <form className="timkiem" action="/cho" method="get">
                {filters.cap.length > 0 && (
                  <input type="hidden" name="cap" value={filters.cap.join(",")} />
                )}
                {filters.mon.length > 0 && (
                  <input type="hidden" name="mon" value={filters.mon.join(",")} />
                )}
                {filters.loai && <input type="hidden" name="loai" value={filters.loai} />}
                {filters.mucDich.length > 0 && (
                  <input type="hidden" name="muc-dich" value={filters.mucDich.join(",")} />
                )}
                {filters.sap && <input type="hidden" name="sap" value={filters.sap} />}
                <label className="sr" htmlFor="q1">
                  Tìm trong chợ
                </label>
                <input
                  key={filters.q}
                  id="q1"
                  type="search"
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Tên bài, tên game, gõ không dấu cũng được"
                />
                <button type="submit" className="nut">
                  Tìm
                </button>
              </form>
            </search>
            {isQueryTooShort(filters.q) && (
              <p className="loi" role="alert">
                Gõ ít nhất 2 ký tự để tìm.
              </p>
            )}
            <div className="thanhcho">
              <div className="dachon">
                <span className="dam" role="status">
                  {state ? "" : `${total} mục`}
                </span>
                {tags.map((tag) => (
                  <Link
                    key={tag.label}
                    className="v"
                    href={marketHref(tag.without)}
                    aria-label={`Bỏ lọc ${tag.label}`}
                  >
                    {tag.label} ×
                  </Link>
                ))}
                {(tags.length > 0 || filters.q) && (
                  <Link className="lien" href="/cho">
                    Xóa lọc
                  </Link>
                )}
              </div>
              <div className="hang">
                <Button variant="outline" className="nutloc" data-filter-open>
                  <Icon name="loc" />
                  Lọc{tags.length > 0 && ` (${tags.length})`}
                </Button>
                <label className="hang" style={{ gap: 8 }}>
                  <span className="phu">Sắp theo</span>
                  <select key={filters.sap} name="sap" form="loc-form" defaultValue={filters.sap}>
                    <option value="">Dùng nhiều</option>
                    <option value="moi">Mới nhất</option>
                  </select>
                </label>
              </div>
            </div>
            <MarketResults
              rows={rows}
              total={total}
              pages={pages}
              current={current}
              filters={filters}
              state={state}
            />
          </div>
        </div>
      </Wrap>
    </FilterScope>
  );
}
