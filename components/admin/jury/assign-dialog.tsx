"use client";

import { useState } from "react";
import { setJudgeTeamsAction } from "@/lib/actions/admin/jury-stages";
import { STAGE_INFO } from "@/lib/jurado/stages";
import type { StageBoard } from "@/lib/queries/jury-stages";
import { Checklist } from "./checklist";
import { FormFooter } from "./form-footer";
import { Modal } from "./modal";
import { useAction } from "./use-action";

type Props = { board: StageBoard; initialJudgeIds: string[]; onClose: () => void };

/** Reparto por salón: los jurados elegidos califican exactamente a los equipos marcados. */
export function AssignDialog({ board, initialJudgeIds, onClose }: Props) {
  const { stage, judges, results } = board;
  const teamsOf = (judgeIds: Iterable<string>) => {
    const chosen = new Set(judgeIds);
    return new Set(judges.filter((judge) => chosen.has(judge.id)).flatMap((judge) => judge.teamIds));
  };
  const [judgeIds, setJudgeIds] = useState(() => new Set(initialJudgeIds));
  const [teamIds, setTeamIds] = useState(() => teamsOf(initialJudgeIds));
  const { error, pending, run } = useAction();

  function chooseJudges(next: Set<string>) {
    // Se suman los equipos que ya tenían los jurados recién marcados; lo elegido a mano se conserva.
    const added = [...next].filter((id) => !judgeIds.has(id));
    setJudgeIds(next);
    setTeamIds((current) => new Set([...current, ...teamsOf(added)]));
  }
  const teams = results.rows.toSorted((a, b) => a.name.localeCompare(b.name, "es"));

  return (
    <Modal
      wide
      title="Repartir equipos"
      description={`Marca a los jurados de un mismo salón y los equipos que verán en la ${STAGE_INFO[stage].label.toLowerCase()}. Reemplaza lo que esos jurados tenían.`}
      busy={pending}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(() => setJudgeTeamsAction({ stage, judgeIds: [...judgeIds], teamIds: [...teamIds] }), onClose);
        }}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Checklist
            legend="Jurados"
            items={judges.map((judge) => ({
              id: judge.id,
              name: judge.name,
              detail: judge.teamIds.length ? `${judge.teamIds.length} ${judge.teamIds.length === 1 ? "equipo" : "equipos"}` : "Sin equipos",
            }))}
            selected={judgeIds}
            onChange={chooseJudges}
            empty="Todavía no hay jurados."
          />
          <Checklist
            legend="Equipos"
            items={teams.map((team) => ({
              id: team.id,
              name: team.name,
              detail: team.judges ? `${team.judges} ${team.judges === 1 ? "jurado" : "jurados"}` : "Sin jurado",
            }))}
            selected={teamIds}
            onChange={setTeamIds}
            empty="Primero confirma los equipos de la etapa."
          />
        </div>
        <FormFooter error={error} pending={pending} disabled={judgeIds.size === 0} label="Guardar reparto" />
      </form>
    </Modal>
  );
}
