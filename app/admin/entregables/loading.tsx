import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto de la pestaña Entregables: tres tarjetas con imagen.
export default function DeliverablesLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
      <p className="sr-only" role="status">
        Cargando los entregables
      </p>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="border border-white/10">
            <Skeleton className="aspect-[16/10] w-full" />
            <div className="space-y-3 p-5">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-6 h-1 w-full" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
