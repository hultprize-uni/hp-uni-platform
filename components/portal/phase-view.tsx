import { Eye, Lock, Medal, Trophy } from "lucide-react";
import { pillClass, SURFACE } from "@/components/admin/ui";
import type { PhaseStatus, TeamJuryResults, TeamStageScore } from "@/lib/portal/phase";
import { formatScore } from "@/lib/jurado/stages";
import motion from "./portal.module.css";
import { SectionTitle } from "./section-title";

/** Puntaje del jurado publicado por la directiva: promedio final y por criterio. */
function JuryScore({ result }: { result: TeamStageScore }) {
  return (
    <div className="rounded border border-white/10 bg-black/25 p-4">
      <p className="text-sm text-white/65">Puntaje del jurado</p>
      <p className="mt-0.5 text-3xl font-semibold tabular-nums text-white">
        {formatScore(result.score)}
        <span className="text-base font-normal text-white/55"> / {result.max}</span>
      </p>
      <dl className="mt-4 space-y-3">
        {result.criteria.map(({ name, value, max }) => (
          <div key={name}>
            <div className="flex items-baseline justify-between text-sm">
              <dt className="text-white/75">{name}</dt>
              <dd className="font-semibold tabular-nums text-white">{formatScore(value)}</dd>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-brand-pink" style={{ width: `${((value ?? 0) / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

type Props = { phase: PhaseStatus; jury: TeamJuryResults; finalists: number; grandFinalists: number };

/** Fase final: semifinal y final con su estado para el equipo. Presentacional. */
export function PhaseView({ phase, jury, finalists, grandFinalists }: Props) {
  const semifinal = phase.published ? phase.semifinal : null;
  // Abierta la semifinal, manda la lista de equipos que confirmó la directiva.
  const known = semifinal !== null || jury.semifinalist !== null;
  const qualified = jury.semifinalist ?? semifinal?.qualified ?? false;
  const finalist = jury.finalist === true;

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
            {known ? (
              <span className={pillClass(qualified ? "success" : "neutral")}>
                {qualified ? (semifinal?.rank ? `Clasificado, puesto ${semifinal.rank}` : "Clasificado") : "No clasificado"}
              </span>
            ) : (
              <span className={pillClass("neutral")}>
                <Lock aria-hidden="true" className="size-3" />
                Bloqueada
              </span>
            )}
          </div>

          {known ? (
            qualified ? (
              <div className="mt-5 space-y-4 text-sm leading-6 text-white/75">
                <p>
                  Tu equipo pasó a la semifinal
                  {typeof semifinal?.average === "number" && (
                    <>
                      {" "}
                      con un promedio de <strong className="font-semibold text-white">{formatScore(semifinal.average)}</strong> en los entregables
                    </>
                  )}
                  . La directiva te enviará por correo la fecha, el lugar y lo que debes preparar.
                </p>
                {jury.semifinal ? (
                  <JuryScore result={jury.semifinal} />
                ) : (
                  <p className="flex items-start gap-2.5 rounded border border-brand-yellow/30 bg-brand-yellow/10 p-3 text-brand-yellow">
                    <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    Las notas de la semifinal se muestran el día de la final.
                  </p>
                )}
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
          className={`${motion.rise} p-6 sm:p-7 ${finalist ? `${motion.glow} rounded border border-brand-pink/45 bg-brand-pink/10` : `${SURFACE} opacity-80`}`}
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="final" className="text-2xl font-semibold">
              Final
            </h2>
            {finalist ? (
              <span className={pillClass("success")}>Clasificado</span>
            ) : jury.finalist === false ? (
              <span className={pillClass("neutral")}>No clasificado</span>
            ) : (
              <span className={pillClass("neutral")}>
                <Lock aria-hidden="true" className="size-3" />
                Bloqueada
              </span>
            )}
          </div>
          {finalist ? (
            <div className="mt-5 space-y-4 text-sm leading-6 text-white/75">
              <p className="flex items-start gap-2.5">
                <Trophy aria-hidden="true" className="mt-1 size-4 shrink-0 text-brand-pink-3" />
                Tu equipo está entre los finalistas. Tendrán 5 minutos de pitch y 5 de preguntas del jurado.
              </p>
              {jury.final && <JuryScore result={jury.final} />}
            </div>
          ) : jury.finalist === false ? (
            <p className="mt-5 text-sm leading-6 text-white/70">
              La final ya tiene a sus equipos y el tuyo no quedó entre ellos. Gracias por llegar hasta aquí.
            </p>
          ) : (
            <div className="mt-5 flex flex-col items-center rounded bg-black/25 px-4 py-8 text-center">
              <Medal aria-hidden="true" className="size-7 text-white/40" />
              <p className="mt-3 max-w-xs text-sm leading-6 text-white/65">
                Se habilita si tu equipo queda entre las {grandFinalists} mejores de la semifinal. Te avisaremos por correo.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
