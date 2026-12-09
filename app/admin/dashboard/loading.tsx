import { Skeleton } from "@/components/admin/skeleton";

// Esqueleto del dashboard: replica el resumen y los dos gráficos para evitar saltos de diseño.
export default function DashboardLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
      <p className="sr-only" role="status">
        Cargando el dashboard
      </p>
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-4 h-4 w-full max-w-md" />
      <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-10" />
        ))}
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        {[0, 1].map((item) => (
          <div key={item}>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="mt-6 h-56 w-full" />
          </div>
        ))}
      </div>
    </main>
  );
}
