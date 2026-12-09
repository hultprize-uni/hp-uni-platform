import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto de las entregas de un entregable: ruta, búsqueda y filas.
export default function DeliverableDetailLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-5xl px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
      <p className="sr-only" role="status">
        Cargando las entregas
      </p>
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-10 w-80 max-w-full" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <Skeleton className="mt-6 h-11 w-full" />
      <div className="mt-6 divide-y divide-white/10 border border-white/10">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="grid gap-4 px-5 py-5 md:grid-cols-3">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-10 w-48" />
          </div>
        ))}
      </div>
    </main>
  );
}
