"use client";

import { useId, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { FIELD } from "../ui";

export type ChecklistItem = { id: string; name: string; detail?: ReactNode };

type Props = {
  legend: string;
  items: ChecklistItem[];
  selected: ReadonlySet<string>;
  onChange: (selected: Set<string>) => void;
  empty: string;
};

const SEARCH_FROM = 9;
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Lista de casillas con conteo, búsqueda cuando es larga y marcado de todas a la vez. */
export function Checklist({ legend, items, selected, onChange, empty }: Props) {
  const [search, setSearch] = useState("");
  const searchId = useId();
  const visible = items.filter((item) => plain(item.name).includes(plain(search.trim())));
  const allVisible = visible.length > 0 && visible.every((item) => selected.has(item.id));

  function toggle(ids: string[], checked: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  }

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <span aria-hidden="true" className="text-sm font-semibold">
          {legend} <span className="font-normal tabular-nums text-white/60">({selected.size})</span>
        </span>
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => toggle(visible.map((item) => item.id), !allVisible)}
            className="min-h-8 rounded px-1 text-sm text-brand-pink-3 underline-offset-4 hover:underline"
          >
            {allVisible ? "Quitar todos" : "Marcar todos"}
          </button>
        )}
      </div>
      {items.length >= SEARCH_FROM && (
        <div className="relative mb-2">
          <label htmlFor={searchId} className="sr-only">
            Buscar en {legend.toLowerCase()}
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/50" />
          <input id={searchId} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar" className={`${FIELD} pl-9`} />
        </div>
      )}
      <div className="max-h-72 divide-y divide-white/10 overflow-y-auto overscroll-contain rounded border border-white/10 bg-black/20">
        {visible.map((item) => (
          <label key={item.id} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm transition-colors hover:bg-white/[0.04]">
            <input
              type="checkbox"
              checked={selected.has(item.id)}
              onChange={(event) => toggle([item.id], event.target.checked)}
              className="size-4 shrink-0 accent-brand-pink"
            />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.name}</span>
            {item.detail && <span className="shrink-0 text-xs text-white/60">{item.detail}</span>}
          </label>
        ))}
        {visible.length === 0 && <p className="px-3 py-4 text-sm text-white/60">{items.length === 0 ? empty : "Sin coincidencias."}</p>}
      </div>
    </fieldset>
  );
}
