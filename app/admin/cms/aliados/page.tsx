import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getLandingEditorial, listPartners } from "@/lib/queries/public";
import { EditorialForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel } from "@/components/admin/cms/layout-parts";
import { SEASON_SECTIONS } from "@/components/admin/cms/sections";
import { PartnersEditor } from "./partners-editor";

export const metadata: Metadata = { title: "Alianzas" };

export default async function CmsPartnersPage() {
  await requireRole("ADMIN");
  const [partners, editorial] = await Promise.all([listPartners({ includeExamples: true }), getLandingEditorial()]);
  return (
    <CmsPage section={SEASON_SECTIONS.aliados}>
      <PartnersEditor partners={partners} />
      <CmsPanel title="Textos de la sección">
        <EditorialForm group="home" fields={["partnersHeading", "partnersCta", "partnersIntro"]} {...editorial} />
      </CmsPanel>
    </CmsPage>
  );
}
