import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Users } from "lucide-react";
import { SLOT_SHORT_TITLES } from "@/lib/deliverables/rules";
import type { SlotOverview } from "@/lib/queries/admin-deliverables";
import { formatShortDateTime } from "./format";
import { PageHeader } from "./page-header";
import { BUTTON, PAGE, pillClass, SURFACE } from "./ui";
import motion from "./motion.module.css";

// Imágenes de apoyo de cada entregable, tomadas del diseño: fotos del evento de la edición anterior.
const IMAGES: Record<string, string> = {
  problematizacion: "/fotos/DSC05379.webp",
  entrevistas: "/fotos/DSC05426.webp",
  "pitch-deck": "/fotos/DSC05401.webp",
};

type Props = {
  slots: SlotOverview[];
  /** Fecha límite de entrega, común a los tres entregables; null si no está configurada. */
  deadline: string | null;
  closed: boolean;
};

/** Vista de la pestaña Entregables (ADM-04): una tarjeta por entregable con su avance. */
export function DeliverablesOverview({ slots, deadline, closed }: Props) {
  const teams = slots[0]?.teams ?? 0;
  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader
        title="Entregables"
        description="Abre un entregable para revisar los archivos y poner la nota de 0 a 20. La nota aparece en el portal del equipo."
      />

      {teams === 0 && (
        <p role="status" className={`${SURFACE} mt-6 px-4 py-3 text-sm leading-6 text-white/70`}>
          Aún no hay equipos admitidos. Los entregables se habilitan cuando se admite una postulación en Inscripciones.
        </p>
      )}

      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {slots.map((slot, index) => (
          <li key={slot.key} style={{ "--i": index } as React.CSSProperties} className={`${motion.row} ${SURFACE} flex flex-col overflow-hidden`}>
            <div className="relative aspect-[16/9] bg-white/5">
              <Image src={IMAGES[slot.key]} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-brand-pink-3">Entregable {index + 1}</span>
                <span className={pillClass(closed ? "brand" : "info")}>{closed ? "Cerrado" : "Abierto"}</span>
              </div>
              <h2 className="mt-2 text-xl font-semibold leading-snug">{SLOT_SHORT_TITLES[slot.key]}</h2>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                <li className="flex items-center gap-2">
                  <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-white/50" />
                  {deadline ? `${closed ? "Cerró" : "Cierra"} el ${formatShortDateTime(deadline)}` : "Sin fecha de cierre"}
                </li>
                <li className="flex items-center gap-2 tabular-nums">
                  <Users aria-hidden="true" className="size-4 shrink-0 text-white/50" />
                  {slot.submitted} de {slot.teams} {slot.teams === 1 ? "equipo entregó" : "equipos entregaron"}
                </li>
                <li className="flex items-center gap-2 tabular-nums">
                  <Check aria-hidden="true" className="size-4 shrink-0 text-white/50" />
                  {slot.graded} {slot.graded === 1 ? "calificado" : "calificados"}
                </li>
              </ul>
              <div className="mt-auto pt-4">
                <Link
                  href={`/admin/entregables/${slot.key}`}
                  aria-label={`Revisar entregas de ${SLOT_SHORT_TITLES[slot.key]}`}
                  className={`${slot.submitted > 0 ? BUTTON.primary : BUTTON.secondary} w-full`}
                >
                  Revisar entregas
                  <ArrowRight aria-hidden="true" />
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
