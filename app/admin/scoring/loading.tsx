import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto del scoring: resumen y tabla de equipos.
export default function ScoringLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
      <p className="sr-only" role="status">
        Cargando el scoring
      </p>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-10" />
        ))}
      </div>
      <div className="mt-8 divide-y divide-white/10 border border-white/10">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="flex items-center gap-6 px-4 py-4">
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="ml-auto h-4 w-1/4" />
          </div>
        ))}
      </div>
    </main>
  );
}
