import { AREAS, PURPOSES, SUBJECTS } from "@piochio/contracts";
import type { Item } from "@/mock";
import { Button } from "@/ui/button";
import { type Filters, topicGroups } from "./filters";

function Group({
  legend,
  name,
  labels,
  chosen,
  count,
}: {
  legend: string;
  name: string;
  labels: Record<string, string>;
  chosen: string[];
  count: (code: string) => number;
}) {
  const options = Object.keys(labels)
    .map((code) => ({ code, total: count(code) }))
    .filter((option) => option.total > 0);
  if (options.length === 0) return null;
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div>
        {options.map(({ code, total }) => (
          <label key={code}>
            <input
              type="checkbox"
              form="loc-form"
              name={name}
              value={code}
              defaultChecked={chosen.includes(code)}
            />
            {labels[code]}
            <small>{total}</small>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FilterPanel({
  items,
  filters,
  found,
}: {
  items: Item[];
  filters: Filters;
  found: number;
}) {
  const { showSubjects, showAreas } = topicGroups(filters.cap);
  const count = (field: "subjects" | "areas" | "purposes") => (code: string) =>
    items.filter((item) => (item[field] as string[]).includes(code)).length;
  return (
    <aside className="loc" id="loc" aria-label="Bộ lọc">
      <div className="hang giua daumo">
        <h2>Lọc</h2>
        <Button variant="text" data-filter-close>
          Đóng
        </Button>
      </div>
      {showSubjects && (
        <Group
          legend="Môn"
          name="mon"
          labels={SUBJECTS}
          chosen={filters.mon}
          count={count("subjects")}
        />
      )}
      {showAreas && (
        <Group
          legend="Lĩnh vực mầm non"
          name="mon"
          labels={AREAS}
          chosen={filters.mon}
          count={count("areas")}
        />
      )}
      <Group
        legend="Dùng để"
        name="muc-dich"
        labels={PURPOSES}
        chosen={filters.mucDich}
        count={count("purposes")}
      />
      <noscript>
        <button type="submit" form="loc-form" className="nut vien">
          Lọc
        </button>
      </noscript>
      <div className="cuoi">
        <Button wide data-filter-close>
          Xem {found} mục
        </Button>
      </div>
    </aside>
  );
}
