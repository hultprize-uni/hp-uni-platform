import Link from "next/link";
import { Download, ExternalLink, FileText } from "lucide-react";
import { DELIVERABLE_SLOTS } from "@/lib/deliverables/rules";
import type { SubmissionRow } from "@/lib/queries/admin-deliverables";
import { formatShortDateTime } from "./format";
import { GradeForm } from "./grade-form";
import { pillClass, SURFACE } from "./ui";
import motion from "./motion.module.css";

const COLUMNS = "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_7rem_5rem_16rem]";

function File({ row }: { row: SubmissionRow }) {
  const { submission } = row;
  if (!submission) return <p className="text-sm text-white/55">Sin entrega todavía</p>;
  const link = submission.fileType === "LINK";
  const Icon = link ? ExternalLink : Download;
  return (
    <div className="flex items-center gap-3">
      <FileText aria-hidden="true" className="size-5 shrink-0 text-white/50" />
      <div className="min-w-0 flex-1">
        <p className="text-sm">{link ? "Enlace de video" : `Archivo ${submission.fileType}`}</p>
        {!submission.href && <p className="text-xs text-white/55">No disponible por ahora</p>}
      </div>
      {submission.href && (
        <a
          href={submission.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${link ? "Abrir el enlace" : "Descargar el archivo"} de ${row.teamName} (se abre en otra pestaña)`}
          className="flex size-10 shrink-0 items-center justify-center rounded text-brand-pink-3 transition-colors hover:bg-brand-pink/15"
        >
          <Icon aria-hidden="true" className="size-4" />
        </a>
      )}
    </div>
  );
}

/** Rótulo de cada dato cuando la fila se apila en pantallas estrechas. */
function Label({ children }: { children: string }) {
  return <p className="mb-1 text-xs text-white/55 lg:hidden">{children}</p>;
}

/** Equipos admitidos con su entrega y la nota de un entregable. Presentacional. */
export function SubmissionsList({ rows, slotKey, filtered }: { rows: SubmissionRow[]; slotKey: string; filtered: boolean }) {
  if (rows.length === 0) {
    return (
      <p role="status" className={`${SURFACE} mt-4 px-4 py-6 text-sm leading-6 text-white/70`}>
        {filtered
          ? "Ningún equipo coincide con la búsqueda."
          : "Aún no hay equipos admitidos. Aparecerán aquí cuando se admita su postulación."}
      </p>
    );
  }
  return (
    <div className={`${SURFACE} mt-4 overflow-hidden`}>
      <div aria-hidden="true" className={`hidden gap-4 bg-(--hp-panel-head) px-4 py-3 text-xs font-medium text-white/60 lg:grid ${COLUMNS}`}>
        <span>Equipo</span>
        <span>Archivo</span>
        <span>Subido</span>
        <span>Avance</span>
        <span>Nota (0 a 20)</span>
      </div>
      <ul className="divide-y divide-white/10 lg:border-t lg:border-white/10">
        {rows.map((row, index) => {
          const percent = Math.round((row.progress / DELIVERABLE_SLOTS.length) * 100);
          return (
            <li
              key={row.teamId}
              style={{ "--i": index } as React.CSSProperties}
              className={`${motion.row} grid grid-cols-2 gap-4 px-4 py-4 transition-colors focus-within:bg-brand-pink/[0.08] hover:bg-white/[0.03] lg:items-center ${COLUMNS}`}
            >
              <div className="col-span-2 min-w-0 lg:col-span-1">
                <Link
                  href={`/admin/inscripciones/${row.teamId}`}
                  className="inline-block py-1 text-sm font-medium [overflow-wrap:anywhere] underline-offset-4 hover:text-brand-pink-3 hover:underline"
                >
                  {row.teamName}
                </Link>
              </div>
              <div className="col-span-2 lg:col-span-1">
                <File row={row} />
              </div>
              <div>
                <Label>Subido</Label>
                <p className="text-sm tabular-nums text-white/70">
                  {row.submission?.uploadedAt ? formatShortDateTime(row.submission.uploadedAt) : "—"}
                </p>
              </div>
              <div>
                <Label>Avance</Label>
                <span
                  className={pillClass(percent === 100 ? "brand" : percent === 0 ? "neutral" : "warning")}
                  title={`${row.progress} de ${DELIVERABLE_SLOTS.length} entregables presentados`}
                >
                  {percent} %
                  <span className="sr-only">
                    : {row.progress} de {DELIVERABLE_SLOTS.length} entregables presentados
                  </span>
                </span>
              </div>
              <div className="col-span-2 lg:col-span-1">
                <Label>Nota (0 a 20)</Label>
                {row.submission ? (
                  <GradeForm teamId={row.teamId} teamName={row.teamName} slotKey={slotKey} initial={row.submission.grade} />
                ) : (
                  <p className="text-sm text-white/55">Se califica cuando entregue.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
