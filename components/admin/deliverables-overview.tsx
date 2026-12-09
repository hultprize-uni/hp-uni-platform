import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { SlotOverview } from "@/lib/queries/admin-deliverables";
import motion from "./motion.module.css";

// Imágenes de apoyo de cada entregable. Son fotos del evento mientras la directiva entrega las definitivas.
const IMAGES: Record<string, string> = {
  problematizacion: "/fotos/DSC05379.webp",
  entrevistas: "/fotos/DSC05426.webp",
  "pitch-deck": "/fotos/DSC05444.webp",
};

/** Vista de la pestaña Entregables (ADM-04): tres tarjetas con el avance de cada entregable. */
export function DeliverablesOverview({ slots }: { slots: SlotOverview[] }) {
  const teams = slots[0]?.teams ?? 0;
  return (
    <main className={`${motion.enter} mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12`}>
      <h1 className="text-balance text-3xl font-bold leading-tight sm:text-4xl">Entregables</h1>
      <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-white/65 sm:text-base">
        Revisa lo que entregó cada equipo aceptado y califícalo de 0 a 20. La nota aparece en el portal del equipo.
      </p>

      {teams === 0 && (
        <p role="status" className="mt-8 border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-white/70">
          Aún no hay equipos aceptados. Los entregables se habilitan para los equipos cuando se acepta su postulación
          en la pestaña Inscripciones.
        </p>
      )}

      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {slots.map((slot, index) => {
          const percent = slot.teams === 0 ? 0 : Math.round((slot.submitted / slot.teams) * 100);
          return (
            <li key={slot.key} style={{ "--i": index } as React.CSSProperties} className={motion.row}>
              <Link
                href={`/admin/entregables/${slot.key}`}
                className="group flex h-full flex-col border border-white/10 bg-white/[0.03] transition-colors hover:border-brand-pink/60"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-white/5">
                  <Image
                    src={IMAGES[slot.key]}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold leading-snug">{slot.title}</h2>
                  <p className="mt-2 text-pretty text-sm leading-6 text-white/65">{slot.description}</p>
                  <div className="mt-auto pt-5">
                    <div
                      role="progressbar"
                      aria-label={`Entregas recibidas de ${slot.title}`}
                      aria-valuemin={0}
                      aria-valuemax={slot.teams}
                      aria-valuenow={slot.submitted}
                      className="h-1 w-full bg-white/10"
                    >
                      <div className="h-full bg-brand-pink" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="mt-2 text-sm tabular-nums text-white/70">
                      {slot.submitted} de {slot.teams} {slot.teams === 1 ? "equipo entregó" : "equipos entregaron"}
                      <span className="text-white/45"> · {slot.graded} calificados</span>
                    </p>
                    <span className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-pink-3 group-hover:text-white">
                      Ver entregas
                      <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
