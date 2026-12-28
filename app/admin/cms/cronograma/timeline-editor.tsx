"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  createTimelineEventAction,
  deleteTimelineEventAction,
  reorderTimelineEventsAction,
  updateTimelineEventAction,
} from "@/lib/actions/admin/cms";
import type { TimelineEventView } from "@/lib/queries/public";
import { EditorDialog } from "@/components/admin/cms/editor-dialog";
import { CmsField, CmsSwitch } from "@/components/admin/cms/field";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { CmsPanel } from "@/components/admin/cms/layout-parts";
import { swapped } from "@/components/admin/cms/order";
import { RowActions } from "@/components/admin/cms/row-actions";
import { useCmsAction } from "@/components/admin/cms/toast";
import { BUTTON, pillClass } from "@/components/admin/ui";

const dates = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// El servidor y el navegador separan los rangos con espacios distintos; se unifican para que el texto coincida.
const dateRange = ({ date, endDate }: TimelineEventView) =>
  dates.formatRange(new Date(date), new Date(endDate ?? date)).replace(/\s/g, " ");

export function TimelineEditor({ events }: { events: TimelineEventView[] }) {
  const { pending, run } = useCmsAction();
  const [editing, setEditing] = useState<TimelineEventView | "new" | null>(null);
  const item = editing === "new" || !editing ? null : editing;

  function move(index: number, offset: number) {
    const previous = events.map(({ id }) => id);
    run(() => reorderTimelineEventsAction(swapped(previous, index, index + offset), previous));
  }

  return (
    <CmsPanel
      title={`Hitos (${events.length})`}
      description="Fechas del programa. El Bootcamp se resume solo en un hito aparte."
      action={
        <button type="button" onClick={() => setEditing("new")} className={BUTTON.primary}>
          <Plus aria-hidden="true" />
          Agregar hito
        </button>
      }
    >
      {events.length === 0 ? (
        <p className="text-sm text-white/65">Aún no hay hitos. Agrega el primero para publicarlo en la web.</p>
      ) : (
        <ol className="-my-4 divide-y divide-white/10">
          {events.map((event, index) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 sm:flex-nowrap">
              <div className="grid min-w-0 flex-1 basis-full gap-x-5 gap-y-1 sm:basis-auto md:grid-cols-[11rem_minmax(0,1fr)]">
                <p className="text-sm tabular-nums text-white/65">{dateRange(event)}</p>
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold [overflow-wrap:anywhere]">
                    {event.title}
                    {event.isBootcamp && <span className={pillClass("brand")}>Bootcamp</span>}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-sm text-white/60">{event.description}</p>
                </div>
              </div>
              <RowActions
                name={event.title}
                first={index === 0}
                last={index === events.length - 1}
                disabled={pending}
                onMove={(offset) => move(index, offset)}
                onEdit={() => setEditing(event)}
                onDelete={() => run(() => deleteTimelineEventAction(event.id))}
                deleteNote="Desaparece del cronograma de la web. No se puede deshacer."
              />
            </li>
          ))}
        </ol>
      )}
      {editing && (
        <EditorDialog
          title={item ? "Editar hito" : "Nuevo hito"}
          submitLabel={item ? undefined : "Agregar hito"}
          action={(data) => (item ? updateTimelineEventAction(item.id, data) : createTimelineEventAction(data))}
          onClose={() => setEditing(null)}
        >
          <CmsField name="title" label="Nombre del hito" max={120} defaultValue={item?.title} wide />
          <CmsField name="date" label="Fecha de inicio" type="date" defaultValue={item?.date.slice(0, 10)} />
          <CmsField name="endDate" label="Fecha de fin" type="date" defaultValue={item?.endDate?.slice(0, 10)} optional />
          <CmsField name="description" label="Descripción" max={1000} defaultValue={item?.description} rows={4} />
          <CmsImageField name="photo" label="Foto" frame="milestone" current={item?.photoUrl} hint="Sin foto, la web usa una de respaldo." />
          <CmsSwitch name="isBootcamp" label="Es una actividad del Bootcamp" defaultChecked={item?.isBootcamp} />
        </EditorDialog>
      )}
    </CmsPanel>
  );
}
