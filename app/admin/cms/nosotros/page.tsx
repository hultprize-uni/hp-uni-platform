import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getLandingEditorial } from "@/lib/queries/public";
import { EditorialCards, EditorialForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";
import { WinnersEditor } from "./winners-editor";

export const metadata: Metadata = { title: "Nosotros" };

export default async function CmsAboutPage() {
  await requireRole("ADMIN");
  const [editorial, winners] = await Promise.all([
    getLandingEditorial(),
    prisma.pastWinner.findMany({ orderBy: [{ edition: "desc" }, { place: "asc" }] }),
  ]);

  return (
    <CmsPage section={LANDING_SECTIONS.nosotros}>
      <CmsPanel title="Capítulo UNI">
        <EditorialForm group="campus" fields={["campusHeading", "teamLinkLabel", "campusIntro", "mission", "vision"]} {...editorial} />
      </CmsPanel>

      <CmsPanel title="Hitos de la comunidad">
        <EditorialForm group="campus" fields={["historyHeading", "historyLinkLabel", "historyLinkUrl"]} {...editorial} />
        <EditorialCards group="history" title="Hitos" itemLabel="hito" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Galería">
        <EditorialForm group="home" fields={["galleryHeading", "galleryIntro"]} {...editorial} />
        <EditorialCards group="gallery" title="Fotos" itemLabel="foto de la galería" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Ganadores" description="Se actualiza una vez por edición.">
        <EditorialForm
          group="home"
          fields={["winnersHeading", "winnersEdition", "winnersIntro"]}
          hints={{ winnersEdition: "Permite cargar la edición nueva con calma y mostrarla al final. Sin ganadores en ese año, la sección se oculta." }}
          {...editorial}
        />
        <WinnersEditor
          shown={editorial.content.home.winnersEdition}
          winners={winners.map(({ id, edition, place, teamName, description, photoUrl, linkedinUrl, updatedAt }) => ({
            id, edition, place, teamName, description, photoUrl, linkedinUrl, version: updatedAt.toISOString(),
          }))}
        />
      </CmsPanel>
    </CmsPage>
  );
}
