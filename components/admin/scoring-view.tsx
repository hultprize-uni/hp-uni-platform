import { Fragment } from "react";
import Link from "next/link";
import { Download, Filter, TriangleAlert } from "lucide-react";
import { FINALISTS, GRAND_FINALISTS, type ScoringRow } from "@/lib/admin/scoring";
import { SLOT_SHORT_TITLES, type DeliverableSlotKey } from "@/lib/deliverables/rules";
import type { ScoringView as ScoringData } from "@/lib/queries/admin-deliverables";
import { PageHeader } from "./page-header";
import { BUTTON, chipClass, PAGE, pillClass, SURFACE, TH } from "./ui";
import motion from "./motion.module.css";

export type ScoringFilter = "semifinal" | "todos" | "final";

/** Equipos que se muestran bajo el corte para ver quiénes quedaron cerca. */
const BELOW_CUTOFF_SHOWN = 3;

const grade = (value: number | null) => (value === null ? "—" : value.toLocaleString("es-PE"));
const average = (value: number | null) =>
  value === null ? "—" : value.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function visibleRows(rows: ScoringRow[], filter: ScoringFilter): ScoringRow[] {
  if (filter === "final") return rows.filter((row) => row.rank !== null && row.rank <= GRAND_FINALISTS);
  if (filter === "todos") return rows;
  const qualified = rows.filter((row) => row.qualified).length;
  return rows.slice(0, qualified + BELOW_CUTOFF_SHOWN);
}

function State({ row }: { row: ScoringRow }) {
  if (row.qualified) return <span className={pillClass("success")}>{row.tiedAtCutoff ? "Clasificado (empate)" : "Clasificado"}</span>;
  return <span className={pillClass("neutral")}>{row.average === null ? "Faltan notas" : "No clasifica"}</span>;
}

/** Vista de la pestaña Puntajes (ADM-05): promedio por equipo y clasificados. Presentacional. */
export function ScoringView({ scoring, filter }: { scoring: ScoringData; filter: ScoringFilter }) {
  const { slots } = scoring;
  const rows = visibleRows(scoring.rows, filter);
  const cutoffIndex = rows.findLastIndex((row) => row.qualified);
  const cutoff = rows[cutoffIndex];
  const filters: { value: ScoringFilter; label: string }[] = [
    { value: "semifinal", label: `Top ${FINALISTS} a semifinal` },
    { value: "todos", label: `Todos los equipos (${scoring.teams})` },
    { value: "final", label: `Top ${GRAND_FINALISTS} a la final` },
  ];

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader
        title="Puntajes generales"
        description={`Promedio automático de los ${slots.length} entregables. Los ${FINALISTS} primeros pasan a semifinal.`}
        actions={
          scoring.teams > 0 && (
            <a href="/admin/scoring/exportar" download className={BUTTON.secondary}>
              Exportar CSV
              <Download aria-hidden="true" />
            </a>
          )
        }
      />

      {scoring.teams === 0 ? (
        <p role="status" className={`${SURFACE} mt-6 px-4 py-3 text-sm leading-6 text-white/70`}>
          Aún no hay equipos admitidos. Los puntajes se arman con las notas de sus entregables.
        </p>
      ) : (
        <>
          <nav aria-label="Filtrar la tabla" className="mt-6 flex flex-wrap gap-2">
            {filters.map((item) => (
              <Link
                key={item.value}
                href={item.value === "semifinal" ? "/admin/scoring" : `/admin/scoring?vista=${item.value}`}
                aria-current={item.value === filter ? "true" : undefined}
                className={chipClass(item.value === filter)}
              >
                {item.value === filter && <Filter aria-hidden="true" className="size-3.5" />}
                {item.label}
              </Link>
            ))}
          </nav>

          {!scoring.final && (
            <p role="status" className="mt-4 flex items-start gap-2 rounded bg-brand-yellow/10 px-4 py-3 text-sm leading-6 text-brand-yellow">
              <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
              <span>
                Resultado provisional: faltan notas de {scoring.pendingCount}{" "}
                {scoring.pendingCount === 1 ? "equipo" : "equipos"}.{" "}
                <Link href="/admin/entregables" className="inline-block py-0.5 font-semibold underline underline-offset-4 hover:text-white">
                  Ir a calificar
                </Link>
              </span>
            </p>
          )}
          {scoring.tieAtCutoff && (
            <p role="status" className="mt-3 rounded bg-brand-yellow/10 px-4 py-3 text-sm leading-6 text-brand-yellow">
              Hay un empate exacto en el puesto {FINALISTS}, así que clasifican más de {FINALISTS} equipos.
            </p>
          )}

          {rows.length === 0 ? (
            <p role="status" className={`${SURFACE} mt-4 px-4 py-6 text-sm text-white/70`}>
              Todavía ningún equipo tiene las {slots.length} notas.
            </p>
          ) : (
            <div className={`${SURFACE} mt-4 overflow-x-auto`}>
              <table className="w-full border-collapse text-left sm:min-w-[40rem]">
                <caption className="sr-only">Equipos admitidos ordenados por el promedio de sus entregables</caption>
                <thead className="bg-(--hp-panel-head)">
                  <tr>
                    <th scope="col" className={`${TH} w-12 sm:w-16`}>
                      <span aria-hidden="true">#</span>
                      <span className="sr-only">Puesto</span>
                    </th>
                    <th scope="col" className={TH}>Equipo</th>
                    {slots.map((slot, index) => (
                      <th key={slot.key} scope="col" className={`${TH} hidden w-16 sm:table-cell`}>
                        <abbr title={SLOT_SHORT_TITLES[slot.key as DeliverableSlotKey]} className="no-underline">
                          E{index + 1}
                        </abbr>
                      </th>
                    ))}
                    <th scope="col" className={`${TH} w-24 text-right sm:w-28 sm:text-left`}>Promedio</th>
                    <th scope="col" className={`${TH} hidden w-44 sm:table-cell`}>Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 border-t border-white/10">
                  {rows.map((row, index) => (
                    <Fragment key={row.id}>
                      <tr className={`transition-colors hover:bg-white/[0.04] ${row.qualified ? "" : "text-white/60"}`}>
                        <td className={`px-3 py-3 text-sm font-semibold tabular-nums sm:px-4 ${row.rank !== null && row.rank <= 3 ? "text-brand-pink-3" : ""}`}>
                          {row.rank === null ? "—" : String(row.rank).padStart(2, "0")}
                        </td>
                        <th scope="row" className="px-2 py-3 text-left text-sm font-medium sm:px-4">
                          <Link href={`/admin/inscripciones/${row.id}`} className="inline-block py-0.5 [overflow-wrap:anywhere] underline-offset-4 hover:text-brand-pink-3 hover:underline">
                            {row.name}
                          </Link>
                          {/* En el celular las notas y el estado van bajo el nombre para que el promedio quede a la vista. */}
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-white/60 sm:hidden">
                            <State row={row} />
                            <span className="tabular-nums">
                              {slots.map((slot, position) => `E${position + 1}: ${grade(row.grades[slot.key])}`).join(", ")}
                            </span>
                          </span>
                        </th>
                        {slots.map((slot) => (
                          <td key={slot.key} className="hidden px-4 py-3 text-sm tabular-nums sm:table-cell">
                            {grade(row.grades[slot.key])}
                          </td>
                        ))}
                        <td className="px-3 py-3 text-right text-base font-semibold tabular-nums sm:px-4 sm:text-left">{average(row.average)}</td>
                        <td className="hidden px-4 py-3 sm:table-cell">
                          <State row={row} />
                        </td>
                      </tr>
                      {index === cutoffIndex && index < rows.length - 1 && cutoff && (
                        <tr>
                          <td colSpan={slots.length + 4} className="border-t-2 border-brand-pink bg-brand-pink/10 px-4 py-2 text-xs font-medium text-brand-pink-3">
                            Línea de corte: puesto {cutoff.rank}, promedio {average(cutoff.average)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-sm text-white/55">Empates: se ordena por la nota de E{slots.length} y luego por la hora de entrega.</p>
        </>
      )}
    </main>
  );
}
