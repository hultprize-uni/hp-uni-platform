import Link from "next/link";
import { Download, Lock } from "lucide-react";
import { STAGE_INFO, STAGES } from "@/lib/jurado/stages";
import type { StageBoard } from "@/lib/queries/jury-stages";
import motion from "../motion.module.css";
import { PageHeader } from "../page-header";
import { BUTTON, chipClass, PAGE } from "../ui";
import { JudgesSection } from "./judges-section";
import { ResultsTable } from "./results-table";
import { StagePanel } from "./stage-panel";

/** Conducción del jurado: etapa, resultados y cuentas. Presentacional. */
export function JuryView({ board }: { board: StageBoard }) {
  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader
        title="Jurado"
        description="Elige los equipos de cada etapa, reparte a los jurados y revisa el puntaje final a medida que califican."
        actions={
          board.results.submitted > 0 && (
            <a href={`/admin/jurados/exportar?etapa=${STAGE_INFO[board.stage].slug}`} download className={BUTTON.secondary}>
              Exportar CSV
              <Download aria-hidden="true" />
            </a>
          )
        }
      />
      <nav aria-label="Etapa" className="mt-6 flex flex-wrap gap-2">
        {STAGES.map((stage) => (
          <Link
            key={stage}
            href={stage === "SEMIFINAL" ? "/admin/jurados" : "/admin/jurados?etapa=final"}
            aria-current={stage === board.stage ? "true" : undefined}
            className={chipClass(stage === board.stage)}
          >
            {board.statuses[stage] === "BLOQUEADA" && <Lock aria-hidden="true" className="size-3.5" />}
            {STAGE_INFO[stage].label}
          </Link>
        ))}
      </nav>
      {/* La clave descarta diálogos y mensajes de la otra etapa. */}
      <StagePanel key={`panel-${board.stage}`} board={board} />
      <ResultsTable board={board} />
      <JudgesSection key={`jurados-${board.stage}`} board={board} />
    </main>
  );
}
