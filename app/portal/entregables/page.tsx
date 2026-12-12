import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getMyDeliverablesAction } from "@/lib/actions/deliverables";
import { DeliverablesDashboard } from "@/components/deliverables/deliverables-dashboard";
import { SectionTitle } from "@/components/portal/section-title";

export const metadata: Metadata = {
  title: "Entregables",
  description:
    "Sube, visualiza y gestiona los entregables de tu equipo para la competencia Hult Prize at UNI.",
  robots: { index: false, follow: false },
};

export default async function EntregablesPage() {
  await requireRole("POSTULANTE");
  const result = await getMyDeliverablesAction();

  return (
    <div className="flex flex-col gap-8">
      <SectionTitle
        as="h1"
        title="Entregables"
        description="Cada entregable tiene su propio archivo. Puedes reemplazarlo libremente antes del cierre del plazo; la nota aparece aquí cuando la directiva lo califica."
      />

      <DeliverablesDashboard
        initialDeliverables={result.data ?? []}
        initialError={result.success ? null : result.message}
      />
    </div>
  );
}
