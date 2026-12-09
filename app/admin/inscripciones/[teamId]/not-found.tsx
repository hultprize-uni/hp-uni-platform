import Link from "next/link";

export default function TeamNotFound() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-20 text-center sm:px-8">
      <h1 className="text-balance text-2xl font-bold">No encontramos esa postulación</h1>
      <p className="mt-3 text-pretty text-sm leading-6 text-white/65">
        Es posible que el enlace sea incorrecto o que la postulación ya no exista.
      </p>
      <Link
        href="/admin/inscripciones"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-brand-pink px-6 text-sm font-semibold text-brand-ink hover:bg-brand-pink-2"
      >
        Volver a inscripciones
      </Link>
    </main>
  );
}
