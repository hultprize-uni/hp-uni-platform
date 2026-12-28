import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getBootcampDetails } from "@/lib/queries/public";
import { CmsPage } from "@/components/admin/cms/layout-parts";
import { SEASON_SECTIONS } from "@/components/admin/cms/sections";
import { BootcampEditor } from "./bootcamp-editor";

export const metadata: Metadata = { title: "Bootcamp" };

export default async function CmsBootcampPage() {
  await requireRole("ADMIN");
  const { details, version } = await getBootcampDetails();
  return (
    <CmsPage section={SEASON_SECTIONS.bootcamp}>
      <BootcampEditor details={details} version={version} />
    </CmsPage>
  );
}
