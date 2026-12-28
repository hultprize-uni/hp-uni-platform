"use client";

import { Trash2 } from "lucide-react";
import { useRef } from "react";
import { deleteWinnerAction, saveWinnerAction } from "@/lib/actions/admin/winners";
import { EditCard } from "@/components/admin/cms/edit-card";
import { CmsField } from "@/components/admin/cms/field";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { CmsPieces } from "@/components/admin/cms/layout-parts";
import { AddPiece } from "@/components/admin/cms/piece-actions";
import { useCmsAction } from "@/components/admin/cms/toast";
import { DecisionDialog } from "@/components/admin/decision-dialog";
import { ICON_BUTTON } from "@/components/admin/ui";

type Winner = {
  id: string;
  edition: number;
  place: number;
  teamName: string;
  description: string;
  photoUrl: string | null;
  linkedinUrl: string | null;
  version: string;
};

function WinnerFields({ winner, edition }: { winner?: Winner; edition?: string }) {
  return (
    <>
      {winner && <input type="hidden" name="id" value={winner.id} />}
      {winner && <input type="hidden" name="version" value={winner.version} />}
      <CmsImageField name="image" label="Foto" frame="winner" current={winner?.photoUrl} />
      <CmsField name="edition" label="Edición" type="number" defaultValue={winner ? String(winner.edition) : edition} />
      <CmsField name="place" label="Puesto" type="number" defaultValue={winner && String(winner.place)} />
      <CmsField name="teamName" label="Nombre del equipo" max={120} defaultValue={winner?.teamName} />
      <CmsField name="linkedinUrl" label="LinkedIn" type="url" max={500} defaultValue={winner?.linkedinUrl} placeholder="https://www.linkedin.com/…" optional />
      <CmsField name="description" label="Descripción" max={600} defaultValue={winner?.description} rows={4} />
    </>
  );
}

function DeleteWinner({ winner }: { winner: Winner }) {
  const confirm = useRef<HTMLDialogElement>(null);
  const { pending, run } = useCmsAction();
  return (
    <>
      <button type="button" disabled={pending} onClick={() => confirm.current?.showModal()} aria-label={`Eliminar ${winner.teamName}`} title="Eliminar" className={ICON_BUTTON}>
        <Trash2 aria-hidden="true" />
      </button>
      <DecisionDialog
        dialogRef={confirm}
        title={`¿Eliminar «${winner.teamName}»?`}
        confirmLabel="Eliminar"
        tone="danger"
        icon={Trash2}
        onClose={() => {}}
        onConfirm={() => {
          confirm.current?.close();
          run(() => deleteWinnerAction(winner.id));
        }}
      >
        <p>Desaparece de la web, junto con su foto. No se puede deshacer.</p>
      </DecisionDialog>
    </>
  );
}

/** Ganadores de todas las ediciones; la landing muestra solo la edición `shown`. */
export function WinnersEditor({ winners, shown }: { winners: Winner[]; shown: string }) {
  return (
    <CmsPieces
      title="Equipos premiados"
      frame="winner"
      action={
        <AddPiece label="Agregar ganador" title="Agregar ganador" action={saveWinnerAction}>
          <WinnerFields edition={shown} />
        </AddPiece>
      }
    >
      {winners.length === 0 && <li className="text-sm text-white/65">Aún no hay ganadores registrados.</li>}
      {winners.map((winner) => (
        <EditCard
          key={winner.id}
          action={saveWinnerAction}
          eyebrow={`Puesto ${winner.place}, edición ${winner.edition}${String(winner.edition) === shown ? "" : " (no se muestra)"}`}
          title={winner.teamName}
          detail={winner.description}
          image={winner.photoUrl}
          frame="winner"
          dialogTitle={`Editar ${winner.teamName}`}
          actions={<DeleteWinner winner={winner} />}
        >
          <WinnerFields winner={winner} />
        </EditCard>
      ))}
    </CmsPieces>
  );
}
