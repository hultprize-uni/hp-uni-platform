import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto del detalle de una postulación: ruta de navegación, encabezado e integrantes.
export default function TeamDetailLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
      <p className="sr-only" role="status">
        Cargando la postulación
      </p>
      <Skeleton className="h-4 w-48" />
      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>
      <div className="mt-10 border-t border-white/10 pt-7">
        <Skeleton className="h-6 w-32" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div key={item} className="space-y-3 border border-white/10 bg-white/[0.03] p-5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-9 w-32" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
