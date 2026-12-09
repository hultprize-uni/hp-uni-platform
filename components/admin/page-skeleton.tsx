import { Skeleton } from "./skeleton";
import { PAGE, SURFACE } from "./ui";

type Props = {
  label: string;
  /** Tarjetas de cifras en la parte superior. */
  stats?: number;
  /** Forma del contenido principal. */
  body: "charts" | "table" | "cards";
};

/** Esqueleto de una página del panel: replica su forma para evitar saltos al cargar. */
export function PageSkeleton({ label, stats = 0, body }: Props) {
  return (
    <main aria-busy="true" className={PAGE}>
      <p className="sr-only" role="status">
        {label}
      </p>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      {stats > 0 && (
        <div className={`mt-6 grid grid-cols-2 gap-3 ${stats === 5 ? "sm:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4"}`}>
          {Array.from({ length: stats }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded" />
          ))}
        </div>
      )}
      {body === "charts" && (
        <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Skeleton className="h-80 rounded" />
          <Skeleton className="h-80 rounded" />
        </div>
      )}
      {body === "cards" && (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-96 rounded" />
          ))}
        </div>
      )}
      {body === "table" && (
        <div className={`${SURFACE} mt-6 divide-y divide-white/10`}>
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex items-center gap-4 px-4 py-4">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2 max-w-48" />
                <Skeleton className="h-3 w-1/3 max-w-32" />
              </div>
              <Skeleton className="h-8 w-24 rounded" />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
