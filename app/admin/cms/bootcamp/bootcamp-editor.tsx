"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { updateBootcampAction } from "@/lib/actions/admin/bootcamp";
import { BOOTCAMP_MODULES, MAX_BOOTCAMP_SESSIONS, type BootcampDetails, type BootcampSession } from "@/lib/cms/bootcamp";
import { EditorDialog } from "@/components/admin/cms/editor-dialog";
import { CmsField, CmsSwitch } from "@/components/admin/cms/field";
import { CmsForm } from "@/components/admin/cms/form";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { CmsPanel } from "@/components/admin/cms/layout-parts";
import { swapped } from "@/components/admin/cms/order";
import { RowActions } from "@/components/admin/cms/row-actions";
import { useCmsAction } from "@/components/admin/cms/toast";
import { formatDay } from "@/components/admin/format";
import { BUTTON, pillClass } from "@/components/admin/ui";

type Module = BootcampSession["module"];

const MODULE_OPTIONS = BOOTCAMP_MODULES.map(({ id, title }) => ({ value: id, label: title }));

/** Cada cambio guarda la agenda completa; la versión evita pisar lo que otra persona haya editado. */
export function BootcampEditor({ details, version }: { details: BootcampDetails; version: string }) {
  const { sessions, lumaUrl } = details;
  const { pending, run } = useCmsAction();
  const [editing, setEditing] = useState<{ module: Module; session?: BootcampSession } | null>(null);
  const session = editing?.session;

  function save(next: BootcampSession[], link = lumaUrl, photo?: { id: string; file: FormDataEntryValue | null }) {
    const data = new FormData();
    data.set("version", version);
    data.set("lumaUrl", link);
    data.set("sessions", JSON.stringify(next));
    if (photo?.file) data.set(`photo-${photo.id}`, photo.file);
    return updateBootcampAction(data);
  }

  function saveSession(data: FormData) {
    const text = (name: string) => String(data.get(name) ?? "");
    const next: BootcampSession = {
      id: session?.id ?? crypto.randomUUID(),
      module: text("module") as Module,
      date: text("date"),
      title: text("title"),
      description: text("description"),
      speakers: text("speakers"),
      startTime: text("startTime"),
      endTime: text("endTime"),
      place: text("place"),
      speakerRole: text("speakerRole"),
      speakerBio: text("speakerBio"),
      speakerPhoto: data.getAll("removePhoto").includes("on") ? "" : session?.speakerPhoto ?? "",
    };
    const list = session ? sessions.map((item) => (item.id === next.id ? next : item)) : [...sessions, next];
    return save(list, lumaUrl, { id: next.id, file: data.get("photo") });
  }

  return (
    <>
      <CmsPanel title="Inscripción en Luma">
        <CmsForm action={(data) => save(sessions, String(data.get("lumaUrl") ?? ""))}>
          <CmsField
            name="lumaUrl"
            label="Enlace del evento"
            type="url"
            max={500}
            defaultValue={lumaUrl}
            placeholder="https://luma.com/…"
            optional
            wide
          />
        </CmsForm>
      </CmsPanel>

      {BOOTCAMP_MODULES.map((module, position) => {
        const items = sessions.filter((item) => item.module === module.id);
        return (
          <CmsPanel
            key={module.id}
            title={`Bloque ${position + 1}: ${module.title}`}
            action={
              <button
                type="button"
                onClick={() => setEditing({ module: module.id })}
                disabled={sessions.length >= MAX_BOOTCAMP_SESSIONS}
                aria-label={`Agregar sesión en ${module.title}`}
                className={BUTTON.secondary}
              >
                <Plus aria-hidden="true" />
                Agregar sesión
              </button>
            }
          >
            {items.length === 0 ? (
              <p className="text-sm text-white/65">Aún no hay sesiones en este bloque.</p>
            ) : (
              <ol className="-my-4 divide-y divide-white/10">
                {items.map((item, index) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
                    <div className="grid min-w-0 flex-1 basis-full gap-x-5 gap-y-1 sm:basis-auto md:grid-cols-[7rem_minmax(0,1fr)]">
                      <p className="text-sm tabular-nums text-white/65">
                        {formatDay(item.date)}
                        {item.startTime && <span className="text-white/55"> · {item.startTime}</span>}
                      </p>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold [overflow-wrap:anywhere]">{item.title}</h3>
                        {item.speakers ? (
                          <p className="mt-0.5 truncate text-sm text-white/60">{item.speakers}</p>
                        ) : (
                          <span className={`${pillClass("warning")} mt-1`}>Ponente por confirmar</span>
                        )}
                      </div>
                    </div>
                    <RowActions
                      name={item.title}
                      first={index === 0}
                      last={index === items.length - 1}
                      disabled={pending}
                      onMove={(offset) => run(() => save(swapped(sessions, sessions.indexOf(item), sessions.indexOf(items[index + offset]))))}
                      onEdit={() => setEditing({ module: module.id, session: item })}
                      onDelete={() => run(() => save(sessions.filter(({ id }) => id !== item.id)))}
                      deleteNote="Desaparece de la agenda del Bootcamp, junto con la foto del ponente. No se puede deshacer."
                    />
                  </li>
                ))}
              </ol>
            )}
          </CmsPanel>
        );
      })}

      {editing && (
        <EditorDialog
          title={session ? "Editar sesión" : "Nueva sesión"}
          submitLabel={session ? undefined : "Agregar sesión"}
          action={saveSession}
          onClose={() => setEditing(null)}
        >
          <CmsField name="title" label="Tema" max={160} defaultValue={session?.title} wide />
          <CmsField name="module" label="Bloque" defaultValue={editing.module} options={MODULE_OPTIONS} />
          <CmsField name="date" label="Fecha" type="date" defaultValue={session?.date} />
          <CmsField name="startTime" label="Hora de inicio" type="time" defaultValue={session?.startTime} optional />
          <CmsField name="endTime" label="Hora de fin" type="time" defaultValue={session?.endTime} optional />
          <CmsField name="place" label="Lugar o modalidad" max={80} defaultValue={session?.place} placeholder="Virtual por Zoom" optional wide />
          <CmsField name="description" label="Descripción" max={1000} defaultValue={session?.description} rows={3} optional />
          <CmsField name="speakers" label="Ponentes" max={200} defaultValue={session?.speakers} placeholder="Por confirmar" optional />
          <CmsField name="speakerRole" label="Cargo y organización" max={160} defaultValue={session?.speakerRole} optional />
          <CmsField name="speakerBio" label="Reseña del ponente" max={400} defaultValue={session?.speakerBio} rows={2} optional />
          <CmsImageField name="photo" label="Foto del ponente (opcional)" frame="speaker" current={session?.speakerPhoto} />
          {session?.speakerPhoto && <CmsSwitch name="removePhoto" label="Quitar la foto actual" />}
        </EditorDialog>
      )}
    </>
  );
}
