import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { SubmissionRow } from "@/lib/queries/admin-deliverables";
import { formatDate } from "./format";
import { GradeForm } from "./grade-form";
import motion from "./motion.module.css";

const COLUMNS = "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)]";

function Submission({ row }: { row: SubmissionRow }) {
  const { submission } = row;
  if (!submission) return <p className="text-sm text-white/45">Sin entrega todavía</p>;
  return (
    <div className="space-y-1 text-sm">
      <p className="text-white/80">
        {submission.fileType === "LINK" ? "Enlace" : submission.fileType}
        {submission.uploadedAt && <span className="text-white/50"> · {formatDate(submission.uploadedAt)}</span>}
      </p>
      {submission.href ? (
        <a
          href={submission.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-1.5 border border-white/15 px-3 text-white/85 transition-colors hover:bg-white/5 hover:text-white"
        >
          {submission.fileType === "LINK" ? "Abrir enlace" : "Abrir archivo"}
          <ExternalLink aria-hidden="true" className="size-3.5" />
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      ) : (
        <p className="text-white/50">El archivo no está disponible por ahora.</p>
      )}
    </div>
  );
}

/** Equipos aceptados con su entrega y la nota de un entregable. Presentacional. */
export function SubmissionsList({ rows, slotKey, filtered }: { rows: SubmissionRow[]; slotKey: string; filtered: boolean }) {
  if (rows.length === 0) {
    return (
      <p role="status" className="mt-6 border border-white/10 bg-white/[0.03] px-4 py-6 text-sm leading-6 text-white/70">
        {filtered
          ? "Ningún equipo coincide con la búsqueda."
          : "Aún no hay equipos aceptados. Aparecerán aquí cuando se acepte su postulación."}
      </p>
    );
  }
  return (
    <div className="mt-6 border border-white/10">
      <div aria-hidden="true" className={`hidden gap-6 bg-white/[0.03] px-5 py-3 text-xs font-medium text-white/50 md:grid ${COLUMNS}`}>
        <span>Equipo</span>
        <span>Entrega</span>
        <span>Nota</span>
      </div>
      <ul className="divide-y divide-white/10">
        {rows.map((row, index) => {
          const leader = row.members.find((member) => member.isLeader) ?? row.members[0];
          return (
            <li
              key={row.teamId}
              style={{ "--i": index } as React.CSSProperties}
              className={`${motion.row} grid gap-4 px-5 py-5 md:items-start md:gap-6 ${COLUMNS}`}
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/inscripciones/${row.teamId}`}
                  className="break-words font-semibold leading-snug hover:text-brand-pink-3"
                >
                  {row.teamName}
                </Link>
                {leader && (
                  <p className="mt-1 break-words text-sm text-white/55">
                    {leader.name}
                    {row.members.length > 1 && ` y ${row.members.length - 1} más`}
                  </p>
                )}
              </div>
              <div>
                <p className="mb-1 text-xs text-white/45 md:hidden">Entrega</p>
                <Submission row={row} />
              </div>
              <div>
                <p className="mb-1 text-xs text-white/45 md:hidden">Nota</p>
                {row.submission ? (
                  <GradeForm teamId={row.teamId} teamName={row.teamName} slotKey={slotKey} initial={row.submission.grade} />
                ) : (
                  <p className="text-sm text-white/45">Se califica cuando entregue.</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
