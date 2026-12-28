"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { deleteOrganizerAction, reorderOrganizersAction, saveOrganizerAction } from "@/lib/actions/admin/organizers";
import { publicImageSource } from "@/lib/cms/image-source";
import type { OrganizerView } from "@/lib/queries/public";
import { EditorDialog } from "@/components/admin/cms/editor-dialog";
import { CmsField } from "@/components/admin/cms/field";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { CmsPanel } from "@/components/admin/cms/layout-parts";
import { swapped } from "@/components/admin/cms/order";
import { RowActions } from "@/components/admin/cms/row-actions";
import { useCmsAction } from "@/components/admin/cms/toast";
import { BUTTON, pillClass } from "@/components/admin/ui";

const GROUPS = [
  { value: "AREA", label: "Dirección de área" },
  { value: "CAMPUS", label: "Campus Director (destacado)" },
] as const;

/** Personas de la organización. Quienes tienen el grupo CAMPUS encabezan la sección con una foto más grande. */
export function TeamEditor({ organizers }: { organizers: OrganizerView[] }) {
  const { pending, run } = useCmsAction();
  const [editing, setEditing] = useState<OrganizerView | "new" | null>(null);
  const person = editing === "new" || !editing ? null : editing;
  const ids = organizers.map(({ id }) => id);

  return (
    <CmsPanel
      title={`Equipo (${organizers.length})`}
      action={
        <button type="button" onClick={() => setEditing("new")} className={BUTTON.primary}>
          <Plus aria-hidden="true" />
          Agregar persona
        </button>
      }
    >
      {organizers.length === 0 ? (
        <p className="text-sm text-white/65">Aún no hay personas. Sin ellas, la sección del equipo no aparece en la web.</p>
      ) : (
        <ol className="-my-4 divide-y divide-white/10">
          {organizers.map((item, index) => {
            const photo = publicImageSource(item.photoUrl);
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
                <div className="flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">
                  {photo ? (
                    <Image src={photo} alt="" width={96} height={96} unoptimized={!photo.startsWith("/")} className="size-12 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full border border-dashed border-white/25 text-sm text-white/55">
                      {item.name.charAt(0)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{item.name}</h3>
                    <p className="mt-0.5 text-sm text-white/60">{item.role}</p>
                  </div>
                  {item.group === "CAMPUS" && <span className={`${pillClass("brand")} ml-auto`}>Destacado</span>}
                </div>
                {/* El orden se intercambia solo entre personas del mismo grupo. */}
                <RowActions
                  name={item.name}
                  first={organizers[index - 1]?.group !== item.group}
                  last={organizers[index + 1]?.group !== item.group}
                  disabled={pending}
                  onMove={(offset) => run(() => reorderOrganizersAction(swapped(ids, index, index + offset)))}
                  onEdit={() => setEditing(item)}
                  onDelete={() => run(() => deleteOrganizerAction(item.id))}
                  deleteNote="Desaparece de la web, junto con su foto. No afecta a su cuenta del panel."
                />
              </li>
            );
          })}
        </ol>
      )}
      {editing && (
        <EditorDialog
          title={person ? `Editar a ${person.name}` : "Agregar persona"}
          submitLabel={person ? undefined : "Agregar"}
          action={(data) => saveOrganizerAction(person?.id ?? null, data)}
          onClose={() => setEditing(null)}
        >
          <CmsImageField name="photo" label="Foto" current={person?.photoUrl} hint="De preferencia cuadrada, con el rostro al centro." />
          <CmsField name="name" label="Nombre y apellido" max={120} defaultValue={person?.name} />
          <CmsField name="role" label="Cargo" max={120} defaultValue={person?.role} />
          <CmsField name="group" label="Ubicación en la sección" defaultValue={person?.group ?? "AREA"} options={GROUPS} />
          <CmsField name="linkedinUrl" label="LinkedIn" type="url" max={500} defaultValue={person?.linkedinUrl} placeholder="https://www.linkedin.com/in/…" optional />
        </EditorDialog>
      )}
    </CmsPanel>
  );
}
