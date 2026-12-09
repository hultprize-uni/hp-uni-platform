import { Fragment } from "react";
import Link from "next/link";
import { AlertTriangle, Trophy } from "lucide-react";
import type { ScoringView as ScoringData } from "@/lib/queries/admin-deliverables";
import { FINALISTS } from "@/lib/admin/scoring";
import motion from "./motion.module.css";

/** "Entregable de entrevistas" -> "Entrevistas" para que la columna sea corta. */
const shortTitle = (title: string) => {
  const short = title.replace("Entregable de ", "");
  return short.charAt(0).toUpperCase() + short.slice(1);
};

const grade = (value: number | null) => (value === null ? "—" : value.toLocaleString("es-PE"));

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-4 py-4 odd:pl-0 sm:px-5 sm:py-5 sm:first:pl-0 sm:odd:pl-5">
      <dt className="text-xs leading-5 text-white/55 sm:text-sm">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums text-white">{value}</dd>
    </div>
  );
}

/** Vista de la pestaña Scoring (ADM-05): promedio por equipo y clasificados a la final. Presentacional. */
export function ScoringView({ scoring }: { scoring: ScoringData }) {
  const { rows, slots } = scoring;
  const cutoffIndex = rows.findLastIndex((row) => row.qualified);
  return (
    <main className={`${motion.enter} mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12`}>
      <h1 className="text-balance text-3xl font-bold leading-tight sm:text-4xl">Scoring</h1>
      <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-white/65 sm:text-base">
        Promedio de las notas de los {slots.length} entregables. Los {FINALISTS} mejores equipos clasifican a la gran
        final.
      </p>

      <section aria-label="Resumen" className="mt-8 border-y border-white/10 sm:mt-10">
        <dl className="grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-4 [&>div:nth-child(n+3)]:border-t [&>div:nth-child(n+3)]:border-white/10 sm:[&>div:nth-child(n+3)]:border-t-0">
          <Metric label="Equipos en competencia" value={scoring.teams} />
          <Metric label="Con todas las notas" value={scoring.completeCount} />
          <Metric label="Por calificar" value={scoring.pendingCount} />
          <Metric label={`Clasificados (cupo ${FINALISTS})`} value={scoring.qualifiedCount} />
        </dl>
      </section>

      {scoring.teams === 0 ? (
        <p role="status" className="mt-8 border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-white/70">
          Aún no hay equipos aceptados. El scoring se arma con las notas de sus entregables.
        </p>
      ) : (
        <>
          <p
            role="status"
            className={`mt-6 border px-4 py-3 text-sm leading-6 ${
              scoring.final
                ? "border-brand-cyan/40 bg-brand-cyan/10 text-brand-cyan"
                : "border-white/10 bg-white/[0.03] text-white/70"
            }`}
          >
            {scoring.final
              ? "Todos los equipos tienen sus notas: la lista de clasificados es definitiva."
              : `Resultado provisional: faltan notas de ${scoring.pendingCount} ${
                  scoring.pendingCount === 1 ? "equipo" : "equipos"
                }. La lista se confirma cuando todos estén calificados.`}
            {!scoring.final && (
              <>
                {" "}
                <Link href="/admin/entregables" className="font-semibold underline underline-offset-4 hover:text-white">
                  Ir a calificar
                </Link>
              </>
            )}
          </p>
          {scoring.tieAtCutoff && (
            <p
              role="status"
              className="mt-3 flex items-start gap-2 border border-brand-yellow/40 bg-brand-yellow/10 px-4 py-3 text-sm leading-6 text-brand-yellow"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Hay equipos empatados en la nota de corte, por lo que clasifican más de {FINALISTS}. La directiva debe
              definir el desempate.
            </p>
          )}

          <div className="mt-8 overflow-x-auto border border-white/10">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <caption className="sr-only">
                Equipos aceptados ordenados por promedio de sus entregables, con los clasificados a la final primero
              </caption>
              <thead className="bg-white/[0.03]">
                <tr className="text-xs font-medium text-white/50">
                  <th scope="col" className="w-16 px-4 py-3">Puesto</th>
                  <th scope="col" className="px-4 py-3">Equipo</th>
                  {slots.map((slot) => (
                    <th key={slot.key} scope="col" className="px-4 py-3 text-right">
                      {shortTitle(slot.title)}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right">Promedio</th>
                  <th scope="col" className="w-40 px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {rows.map((row, index) => (
                  <Fragment key={row.id}>
                    <tr
                      className={`${row.qualified ? "bg-brand-pink/[0.06]" : ""} transition-colors hover:bg-white/[0.04]`}
                    >
                      <td className="px-4 py-3.5 text-sm font-semibold tabular-nums text-white/80">{row.rank ?? "—"}</td>
                      <th scope="row" className="px-4 py-3.5 text-left font-normal">
                        <Link href={`/admin/inscripciones/${row.id}`} className="break-words font-semibold hover:text-brand-pink-3">
                          {row.name}
                        </Link>
                      </th>
                      {slots.map((slot) => (
                        <td key={slot.key} className="px-4 py-3.5 text-right text-sm tabular-nums text-white/75">
                          {grade(row.grades[slot.key])}
                        </td>
                      ))}
                      <td className="px-4 py-3.5 text-right text-base font-semibold tabular-nums">{grade(row.average)}</td>
                      <td className="px-4 py-3.5">
                        {row.qualified ? (
                          <span className="inline-flex items-center gap-1.5 border border-brand-pink/40 bg-brand-pink/10 px-2 py-1 text-xs font-medium text-brand-pink-3">
                            <Trophy aria-hidden="true" className="size-3.5" />
                            {row.tiedAtCutoff ? "Clasifica (empate)" : "Clasificado"}
                          </span>
                        ) : row.average === null ? (
                          <span className="text-xs text-white/50">Faltan notas</span>
                        ) : (
                          <span className="text-xs text-white/50">No clasifica</span>
                        )}
                      </td>
                    </tr>
                    {index === cutoffIndex && cutoffIndex < rows.length - 1 && (
                      <tr aria-hidden="true">
                        <td colSpan={slots.length + 4} className="border-t-2 border-brand-pink/60 bg-white/[0.02] px-4 py-1.5 text-xs text-white/50">
                          Línea de corte
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
