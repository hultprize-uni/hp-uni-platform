import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { homeValues } from "@/lib/cms/home-content";
import { getHomeContentRecord, getLandingEditorial } from "@/lib/queries/public";
import { CmsField } from "@/components/admin/cms/field";
import { EditorialCards, EditorialForm, HomeForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";

export const metadata: Metadata = { title: "Preguntas y cierre" };

export default async function CmsFaqPage() {
  await requireRole("ADMIN");
  const [home, editorial] = await Promise.all([getHomeContentRecord(), getLandingEditorial()]);
  const values = homeValues(home.content);

  return (
    <CmsPage section={LANDING_SECTIONS.preguntas}>
      <CmsPanel title="Preguntas frecuentes">
        <EditorialForm group="home" fields={["faqHeading"]} {...editorial} />
        <EditorialCards group="faq" title="Preguntas" itemLabel="pregunta" titleLabel="Pregunta" textLabel="Respuesta" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Cierre de la página">
        <HomeForm version={home.version}>
          <CmsField name="footerHeading" label="Mensaje de cierre" max={160} defaultValue={values.footerHeading} rows={2} />
          <CmsField name="footerCtaLabel" label="Botón de inscripción" max={40} defaultValue={values.footerCtaLabel} />
        </HomeForm>
      </CmsPanel>

      <CmsPanel title="Pie de página" description="Se repite en todas las páginas públicas.">
        <EditorialForm group="site" fields={["footerText"]} {...editorial} />
      </CmsPanel>
    </CmsPage>
  );
}
