import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { homeValues } from "@/lib/cms/home-content";
import { getHomeContentRecord, getLandingEditorial } from "@/lib/queries/public";
import { CmsField } from "@/components/admin/cms/field";
import { EditorialCards, EditorialForm, HomeForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";

export const metadata: Metadata = { title: "Presentación" };

export default async function CmsPresentationPage() {
  await requireRole("ADMIN");
  const [home, editorial] = await Promise.all([getHomeContentRecord(), getLandingEditorial()]);
  const values = homeValues(home.content);

  return (
    <CmsPage section={LANDING_SECTIONS.presentacion}>
      <CmsPanel title="Tres escenas" description="De la idea al pitch, justo debajo de la portada.">
        <EditorialForm group="home" fields={["scenesHeading"]} {...editorial} />
        <EditorialCards group="scenes" title="Escenas" itemLabel="escena" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Qué es Hult Prize">
        <HomeForm version={home.version}>
          <CmsField name="aboutHeading" label="Título" max={120} defaultValue={values.aboutHeading} />
          <CmsField name="aboutCtaLabel" label="Botón que lleva al cronograma" max={60} defaultValue={values.aboutCtaLabel} />
          <CmsField name="aboutText" label="Descripción" max={2000} defaultValue={values.aboutText} rows={4} />
        </HomeForm>
        <EditorialCards group="aboutSteps" title="Pasos" itemLabel="paso" {...editorial} />
        <EditorialCards group="aboutPhoto" title="Foto" itemLabel="foto de la presentación" {...editorial} />
      </CmsPanel>

      <CmsPanel title="Competencia global">
        <EditorialForm group="global" fields={["globalHeading", "globalMission", "globalLinkLabel", "globalLinkUrl"]} {...editorial} />
        <EditorialCards group="stages" title="Etapas, del campus a la final" itemLabel="etapa" {...editorial} />
      </CmsPanel>
    </CmsPage>
  );
}
