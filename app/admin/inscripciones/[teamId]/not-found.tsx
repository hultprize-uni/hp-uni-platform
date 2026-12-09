import Link from "next/link";
import { BUTTON } from "@/components/admin/ui";

export default function TeamNotFound() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-20 text-center sm:px-8">
      <h1 className="text-balance text-2xl font-bold">No encontramos esa postulación</h1>
      <p className="mt-3 text-pretty text-sm leading-6 text-white/65">
        Es posible que el enlace sea incorrecto o que la postulación ya no exista.
      </p>
      <Link href="/admin/inscripciones" className={`${BUTTON.primary} mt-6`}>
        Volver a inscripciones
      </Link>
    </main>
  );
}
