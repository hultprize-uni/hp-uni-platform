import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getLandingEditorial, listTimelineEvents } from "@/lib/queries/public";
import { EditorialCards, EditorialForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { SEASON_SECTIONS } from "@/components/admin/cms/sections";
import { TimelineEditor } from "./timeline-editor";

export const metadata: Metadata = { title: "Cronograma" };

export default async function CmsTimelinePage() {
  await requireRole("ADMIN");
  const [events, editorial] = await Promise.all([listTimelineEvents(), getLandingEditorial()]);
  return (
    <CmsPage section={SEASON_SECTIONS.cronograma}>
      <TimelineEditor events={events} />
      <CmsPanel title="Hito del Bootcamp" description="Encabeza el cronograma. Sus fechas salen de las sesiones publicadas en Bootcamp.">
        <EditorialCards group="bootcampMilestone" title="Texto y foto" itemLabel="hito del Bootcamp" {...editorial} />
      </CmsPanel>
      <CmsPanel title="Textos de la landing">
        <EditorialForm group="home" fields={["journeyHeading", "journeyScheduleCta", "journeyBootcampCta"]} {...editorial} />
      </CmsPanel>
    </CmsPage>
  );
}
