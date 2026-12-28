import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getLandingEditorial } from "@/lib/queries/public";
import { EditorialCards, EditorialForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";

export const metadata: Metadata = { title: "Participar" };

export default async function CmsJoinPage() {
  await requireRole("ADMIN");
  const editorial = await getLandingEditorial();

  return (
    <CmsPage section={LANDING_SECTIONS.participar}>
      <CmsPanel title="Requisitos">
        <EditorialForm group="home" fields={["requirementsHeading", "requirementsIntro", "requirementsPrompt", "requirementsCta"]} {...editorial} />
        <EditorialCards group="requirements" title="Tarjetas" itemLabel="requisito" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Objetivos de Desarrollo Sostenible">
        <EditorialForm
          group="home"
          fields={["goalsHeading", "goalsIntro", "goalsExampleTeam"]}
          hints={{ goalsExampleTeam: "Escribe el nombre tal como figura en Ganadores. Vacío, no se muestra ningún ejemplo." }}
          {...editorial}
        />
      </CmsPanel>

      <CmsPanel title="Búsqueda de equipo">
        <EditorialForm group="home" fields={["matchmakingCta"]} {...editorial} />
        <EditorialCards group="matchmaking" title="Mensaje y foto" itemLabel="búsqueda de equipo" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Grupo de WhatsApp" description="Ventana que se abre con el botón de búsqueda de equipo.">
        <EditorialForm
          group="site"
          fields={["whatsappUrl"]}
          hints={{ whatsappUrl: "También se envía en los correos de inscripción y admisión." }}
          {...editorial}
        />
        <div className="mt-6 border-t border-white/10 pt-5">
          <EditorialForm group="home" fields={["communityHeading", "communityCta", "communityText"]} {...editorial} />
        </div>
      </CmsPanel>
    </CmsPage>
  );
}
