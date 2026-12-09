import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto mientras se consultan las inscripciones: replica la forma de la vista para evitar saltos de diseño.
export default function EnrollmentsLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
      <p className="sr-only" role="status">
        Cargando inscripciones
      </p>
      <Skeleton className="h-10 w-56" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-6" />
        ))}
      </div>
      <div className="mt-9 flex gap-3">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 w-24" />
      </div>
      <div className="mt-4 flex gap-2">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-9 w-28" />
        ))}
      </div>
      <div className="mt-6 divide-y divide-white/10 border border-white/10">
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="flex items-center gap-4 px-4 py-5">
            <div className="w-1/4 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <Skeleton className="hidden h-4 w-1/4 lg:block" />
            <Skeleton className="hidden h-4 w-1/5 lg:block" />
            <Skeleton className="ml-auto h-6 w-20" />
          </div>
        ))}
      </div>
    </main>
  );
}
