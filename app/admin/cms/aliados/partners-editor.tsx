"use client";

import { useState } from "react";
import Image from "next/image";
import { Plus } from "lucide-react";
import { createPartnerAction, deletePartnerAction, reorderPartnersAction, updatePartnerAction } from "@/lib/actions/admin/cms";
import { publicImageSource } from "@/lib/cms/image-source";
import type { PartnerView } from "@/lib/queries/public";
import { SPONSOR_LEVELS } from "@/lib/sponsorship";
import { EditorDialog } from "@/components/admin/cms/editor-dialog";
import { CmsField } from "@/components/admin/cms/field";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { CmsPanel } from "@/components/admin/cms/layout-parts";
import { swapped } from "@/components/admin/cms/order";
import { RowActions } from "@/components/admin/cms/row-actions";
import { useCmsAction } from "@/components/admin/cms/toast";
import { BUTTON, pillClass } from "@/components/admin/ui";

type PartnerType = PartnerView["type"];

const GROUPS: { type: PartnerType; title: string; description: string; add: string; empty: string }[] = [
  {
    type: "SPONSOR",
    title: "Patrocinadores",
    description: "Encabezan el carrusel de la landing.",
    add: "Agregar patrocinador",
    empty: "Aún no hay patrocinadores.",
  },
  {
    type: "ALIADO",
    title: "Comunidades y medios",
    description: "Siguen a los patrocinadores en el carrusel.",
    add: "Agregar comunidad",
    empty: "Aún no hay comunidades aliadas.",
  },
];

const TYPES = [
  { value: "SPONSOR", label: "Patrocinador" },
  { value: "ALIADO", label: "Comunidad aliada o medio" },
] as const;

const LEVELS = [
  { value: "", label: "Sin nivel" },
  ...SPONSOR_LEVELS.map(({ id, name }) => ({
    value: name,
    label: name,
    hint: id === "principal" ? "Destacado en la página de sponsors" : undefined,
  })),
];

/** Opciones y valor inicial del nivel. Una categoría escrita antes a mano que no sea un nivel se conserva como opción. */
function levelField(category?: string | null) {
  const saved = category?.trim() ?? "";
  const known = LEVELS.find(({ value }) => value.toLowerCase() === saved.toLowerCase());
  return known
    ? { options: LEVELS, defaultValue: known.value }
    : { options: [...LEVELS, { value: saved, label: saved }], defaultValue: saved };
}

export function PartnersEditor({ partners }: { partners: PartnerView[] }) {
  const { pending, run } = useCmsAction();
  const [editing, setEditing] = useState<{ type: PartnerType; partner?: PartnerView } | null>(null);
  const partner = editing?.partner;

  // El orden guardado es común a los dos grupos: se intercambian las posiciones de los dos vecinos del grupo.
  function move(from: PartnerView, to: PartnerView) {
    const ids = partners.map(({ id }) => id);
    run(() => reorderPartnersAction(swapped(ids, ids.indexOf(from.id), ids.indexOf(to.id))));
  }

  return (
    <>
      {GROUPS.map(({ type, title, description, add, empty }) => {
        const items = partners.filter((item) => item.type === type);
        return (
          <CmsPanel
            key={type}
            title={`${title} (${items.length})`}
            description={description}
            action={
              <button type="button" onClick={() => setEditing({ type })} className={BUTTON.secondary}>
                <Plus aria-hidden="true" />
                {add}
              </button>
            }
          >
            {items.length === 0 ? (
              <p className="text-sm text-white/65">{empty}</p>
            ) : (
              <ol className="-my-4 divide-y divide-white/10">
                {items.map((item, index) => {
                  const logo = publicImageSource(item.logoUrl);
                  return (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
                      <div className="flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">
                        {logo ? (
                          <Image src={logo} alt="" width={80} height={56} unoptimized className="h-12 w-[4.5rem] shrink-0 rounded bg-white object-contain p-1" />
                        ) : (
                          <span className="grid h-12 w-[4.5rem] shrink-0 place-items-center rounded border border-dashed border-white/25 text-xs text-white/55">
                            Sin logo
                          </span>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{item.name}</h3>
                          {item.websiteUrl && <p className="mt-0.5 truncate text-sm text-white/60">{URL.parse(item.websiteUrl)?.hostname}</p>}
                        </div>
                        {item.category && <span className={`${pillClass("brand")} ml-auto`}>{item.category}</span>}
                      </div>
                      <RowActions
                        name={item.name}
                        first={index === 0}
                        last={index === items.length - 1}
                        disabled={pending}
                        onMove={(offset) => move(item, items[index + offset])}
                        onEdit={() => setEditing({ type, partner: item })}
                        onDelete={() => run(() => deletePartnerAction(item.id))}
                        deleteNote="Desaparece de la landing y de la página de sponsors, junto con su logo. No se puede deshacer."
                      />
                    </li>
                  );
                })}
              </ol>
            )}
          </CmsPanel>
        );
      })}

      {editing && (
        <EditorDialog
          title={partner ? `Editar ${partner.name}` : "Nueva alianza"}
          submitLabel={partner ? undefined : "Agregar"}
          action={(data) => (partner ? updatePartnerAction(partner.id, data) : createPartnerAction(data))}
          onClose={() => setEditing(null)}
        >
          <CmsField name="name" label="Nombre" max={120} defaultValue={partner?.name} />
          <CmsField name="type" label="Tipo" defaultValue={editing.type} options={TYPES} />
          <CmsImageField
            name="logo"
            label="Logo"
            current={partner?.logoUrl}
            logo
            hint="De preferencia, la versión para fondo claro. Sin logo se muestra el nombre."
          />
          <CmsField
            name="category"
            label="Nivel de patrocinio"
            {...levelField(partner?.category)}
            optional
          />
          <CmsField name="websiteUrl" label="Enlace a su web o redes" type="url" defaultValue={partner?.websiteUrl} placeholder="https://" optional />
        </EditorDialog>
      )}
    </>
  );
}
