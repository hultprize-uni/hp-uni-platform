import { Fragment } from "react";
import Link from "next/link";
import { formatScore, STAGE_INFO, STAGE_SLOTS, type ResultRow } from "@/lib/jurado/stages";
import type { StageBoard } from "@/lib/queries/jury-stages";
import { pillClass, SURFACE, TH } from "../ui";

function Progress({ row }: { row: ResultRow }) {
  if (row.judges === 0) return <span className={pillClass("warning")}>Sin jurado</span>;
  const done = row.submitted >= row.judges;
  return (
    <span className={pillClass(done ? "success" : "neutral")}>
      {row.submitted} de {row.judges}
    </span>
  );
}

/** Puntaje final de la etapa, por puesto, con el corte y los empates que resuelve el jurado. */
export function ResultsTable({ board }: { board: StageBoard }) {
  const { stage, rubric, results } = board;
  const { rows, max, cutoffTie } = results;
  const criteria = rubric?.criteria ?? [];
  const slots = STAGE_SLOTS[stage];
  const cutoffIndex = rows.findLastIndex((row) => row.qualified);
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="resultados" className="mt-10">
      <h2 id="resultados" className="text-xl font-semibold">
        Resultados de la {STAGE_INFO[stage].label.toLowerCase()}
      </h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-white/65">
        El puntaje final es el promedio de todos los jurados del equipo, sobre {max}.{" "}
        {new Set(criteria.map((item) => item.weight)).size === 1 ? "Los criterios valen lo mismo." : "Cada criterio cuenta según su peso."}
        {!results.complete && results.submitted > 0 && " Es provisional hasta que lleguen todas las evaluaciones."}
      </p>
      {cutoffTie.length > 0 && (
        <p role="status" className="mt-4 rounded bg-brand-yellow/10 px-4 py-3 text-sm leading-6 text-brand-yellow">
          Empate en el {stage === "FINAL" ? "primer puesto" : `último de los ${slots} cupos`}:{" "}
          {new Intl.ListFormat("es-PE").format(rows.filter((row) => cutoffTie.includes(row.id)).map((row) => row.name))}. Las bases lo resuelven por
          deliberación del jurado y, si no hay consenso, por votación.
        </p>
      )}

      <div className={`${SURFACE} mt-4 overflow-x-auto`}>
        <table className="w-full border-collapse text-left md:min-w-[44rem]">
          <caption className="sr-only">Equipos ordenados por su puntaje final</caption>
          <thead className="bg-(--hp-panel-head)">
            <tr>
              <th scope="col" className={`${TH} w-12 sm:w-16`}>
                <span aria-hidden="true">#</span>
                <span className="sr-only">Puesto</span>
              </th>
              <th scope="col" className={TH}>Nombre</th>
              {criteria.map((item) => (
                <th key={item.id} scope="col" className={`${TH} hidden md:table-cell`}>{item.name}</th>
              ))}
              <th scope="col" className={`${TH} hidden md:table-cell`}>Evaluaciones</th>
              <th scope="col" className={`${TH} text-right`}>Puntaje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 border-t border-white/10">
            {rows.map((row, index) => (
              <Fragment key={row.id}>
                <tr className={`transition-colors hover:bg-white/[0.04] ${row.qualified || row.rank === null ? "" : "text-white/70"}`}>
                  <td className={`px-4 py-3 text-sm font-semibold tabular-nums ${row.rank !== null && row.rank <= 3 ? "text-brand-pink-3" : ""}`}>
                    {row.rank === null ? "—" : String(row.rank).padStart(2, "0")}
                  </td>
                  <th scope="row" className="px-2 py-3 text-left text-sm font-medium sm:px-4">
                    <Link href={`/admin/inscripciones/${row.id}`} className="inline-block py-0.5 underline-offset-4 [overflow-wrap:anywhere] hover:text-brand-pink-3 hover:underline">
                      {row.name}
                    </Link>
                    {row.tied && <span className="ml-2 text-xs font-normal text-brand-yellow">Empate</span>}
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal tabular-nums text-white/60 md:hidden">
                      <Progress row={row} />
                      {row.score !== null && criteria.map((item) => `${item.name} ${formatScore(row.criteria[item.id])}`).join(", ")}
                    </span>
                  </th>
                  {criteria.map((item) => (
                    <td key={item.id} className="hidden px-4 py-3 text-sm tabular-nums md:table-cell">{formatScore(row.criteria[item.id])}</td>
                  ))}
                  <td className="hidden px-4 py-3 md:table-cell">
                    <Progress row={row} />
                  </td>
                  <td className="px-4 py-3 text-right text-base font-semibold tabular-nums">{formatScore(row.score)}</td>
                </tr>
                {stage === "SEMIFINAL" && index === cutoffIndex && index < rows.length - 1 && (
                  <tr>
                    <td colSpan={criteria.length + 4} className="border-t-2 border-brand-pink bg-brand-pink/10 px-4 py-2 text-xs font-medium text-brand-pink-3">
                      {cutoffTie.length > 0 ? `Corte de los ${slots} finalistas, con un empate por resolver` : `Pasan a la final los ${slots} primeros`}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
