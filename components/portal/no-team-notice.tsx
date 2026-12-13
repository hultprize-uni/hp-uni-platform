import Link from "next/link";
import { Users } from "lucide-react";
import { BUTTON, SURFACE } from "@/components/admin/ui";

/** Aviso cuando la cuenta todavía no está vinculada a un equipo. */
export function NoTeamNotice() {
  return (
    <div className={`${SURFACE} flex flex-col items-center px-6 py-14 text-center`}>
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-pink/15 text-brand-pink-3">
        <Users aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">Tu cuenta aún no tiene equipo</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
        Completa tu inscripción para ver aquí tu equipo, tus entregables y las fechas importantes.
      </p>
      <Link href="/registro" className={`${BUTTON.primary} mt-6`}>
        Completar inscripción
      </Link>
    </div>
  );
}
