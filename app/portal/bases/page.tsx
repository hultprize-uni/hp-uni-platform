import type { Metadata } from "next";
import { BookOpen, Download, Hourglass } from "lucide-react";
import { BUTTON, SURFACE } from "@/components/admin/ui";
import { SectionTitle } from "@/components/portal/section-title";
import { requireRole } from "@/lib/auth/session";
import { basesUrl } from "@/lib/portal/nav";

export const metadata: Metadata = { title: "Bases" };

export default async function PortalBasesPage() {
  await requireRole("POSTULANTE");
  const url = basesUrl();

  return (
    <div className="space-y-8">
      <SectionTitle
        as="h1"
        title="Bases del concurso"
        description="Reglas, criterios de evaluación y fechas oficiales de Hult Prize at UNI 2027."
      />

      <div className={`${SURFACE} flex flex-col items-center px-6 py-14 text-center`}>
        <span className="flex size-12 items-center justify-center rounded-full bg-brand-pink/15 text-brand-pink-3">
          {url ? <BookOpen aria-hidden="true" className="size-6" /> : <Hourglass aria-hidden="true" className="size-6" />}
        </span>
        {url ? (
          <>
            <h2 className="mt-4 text-xl font-semibold">Bases 2027</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
              Documento oficial en PDF. Conviene leerlo completo antes de preparar tus entregables.
            </p>
            <a href={url} target="_blank" rel="noopener noreferrer" className={`${BUTTON.primary} mt-6`}>
              Abrir las bases
              <Download aria-hidden="true" />
            </a>
          </>
        ) : (
          <>
            <h2 className="mt-4 text-xl font-semibold">Las bases se publicarán pronto</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
              Cuando la organización las publique, las encontrarás aquí y te avisaremos por correo.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
