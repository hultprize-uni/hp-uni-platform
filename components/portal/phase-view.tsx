import { Eye, Lock, Medal } from "lucide-react";
import { pillClass, SURFACE } from "@/components/admin/ui";
import type { PhaseStatus } from "@/lib/portal/phase";
import motion from "./portal.module.css";
import { SectionTitle } from "./section-title";

type Props = { phase: PhaseStatus; finalists: number; grandFinalists: number };

/** Fase final: semifinal y final con su estado para el equipo. Presentacional. */
export function PhaseView({ phase, finalists, grandFinalists }: Props) {
  const semifinal = phase.published ? phase.semifinal : null;
  const qualified = semifinal?.qualified ?? false;

  return (
    <div className="space-y-8">
      <SectionTitle
        as="h1"
        title="Fase final"
        description={`La semifinal se habilita si tu equipo queda entre los ${finalists} mejores promedios. La final, si quedas en el top ${grandFinalists}.`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="semifinal"
          className={`${motion.rise} rounded border p-6 sm:p-7 ${
            qualified ? `${motion.glow} border-brand-pink/45 bg-brand-pink/10` : "border-white/10 bg-(--hp-panel)"
          }`}
          style={{ "--i": 0 } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="semifinal" className="text-2xl font-semibold">
              Semifinal
            </h2>
            {semifinal ? (
              <span className={pillClass(qualified ? "success" : "neutral")}>
                {qualified ? (semifinal.rank ? `Clasificado · puesto ${semifinal.rank}` : "Clasificado") : "No clasificado"}
              </span>
            ) : (
              <span className={pillClass("neutral")}>
                <Lock aria-hidden="true" className="size-3" />
                Bloqueada
              </span>
            )}
          </div>

          {semifinal ? (
            qualified ? (
              <div className="mt-5 space-y-4 text-sm leading-6 text-white/75">
                <p>
                  Tu equipo pasó a la semifinal con un promedio de{" "}
                  <strong className="font-semibold text-white">
                    {semifinal.average?.toLocaleString("es-PE", { minimumFractionDigits: 2 })}
                  </strong>
                  . La directiva te enviará por correo la fecha, el lugar y lo que debes preparar.
                </p>
                <p className="flex items-start gap-2.5 rounded border border-brand-yellow/30 bg-brand-yellow/10 p-3 text-brand-yellow">
                  <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  Las notas de la semifinal se muestran el día de la final.
                </p>
              </div>
            ) : (
              <p className="mt-5 text-sm leading-6 text-white/70">
                Tu equipo no quedó entre los {finalists} primeros puestos. Gracias por participar: tu esfuerzo en los entregables
                suma a la comunidad de Hult Prize at UNI.
              </p>
            )
          ) : (
            <p className="mt-5 text-sm leading-6 text-white/70">
              Se habilita cuando la directiva publique los resultados de los entregables. Si tu equipo queda entre los {finalists}{" "}
              primeros, te avisaremos por correo.
            </p>
          )}
        </section>

        <section
          aria-labelledby="final"
          className={`${SURFACE} ${motion.rise} p-6 opacity-80 sm:p-7`}
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="final" className="text-2xl font-semibold text-white/80">
              Final
            </h2>
            <span className={pillClass("neutral")}>
              <Lock aria-hidden="true" className="size-3" />
              Bloqueada
            </span>
          </div>
          <div className="mt-5 flex flex-col items-center rounded bg-black/25 px-4 py-8 text-center">
            <Medal aria-hidden="true" className="size-7 text-white/40" />
            <p className="mt-3 max-w-xs text-sm leading-6 text-white/65">
              Se habilita si tu equipo queda entre las {grandFinalists} mejores de la semifinal. Te avisaremos por correo.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
