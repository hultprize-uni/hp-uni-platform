import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getLandingEditorial, listOrganizers } from "@/lib/queries/public";
import { EditorialForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";
import { TeamEditor } from "./team-editor";

export const metadata: Metadata = { title: "Equipo y contacto" };

export default async function CmsTeamPage() {
  await requireRole("ADMIN");
  const [organizers, editorial] = await Promise.all([listOrganizers({ includeExamples: true }), getLandingEditorial()]);

  return (
    <CmsPage section={LANDING_SECTIONS.equipo}>
      <TeamEditor organizers={organizers} />

      <CmsPanel title="Textos del equipo">
        <EditorialForm group="home" fields={["teamHeading", "teamIntro"]} {...editorial} />
      </CmsPanel>

      <CmsPanel title="Contacto">
        <EditorialForm
          group="site"
          fields={["contactEmail"]}
          hints={{ contactEmail: "Se muestra en toda la web y recibe las respuestas a los correos que envía el sistema." }}
          {...editorial}
        />
        <div className="mt-6 border-t border-white/10 pt-5">
          <EditorialForm group="home" fields={["contactHeading", "contactIntro"]} {...editorial} />
        </div>
      </CmsPanel>
    </CmsPage>
  );
}
