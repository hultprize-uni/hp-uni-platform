// Esqueleto mientras se consultan las inscripciones: conserva la forma de la lista para evitar saltos de diseño.
const bar = "animate-pulse rounded bg-white/10 motion-reduce:animate-none";

export default function EnrollmentsLoading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
      <p className="sr-only" role="status">
        Cargando inscripciones
      </p>
      <div className={`${bar} h-10 w-56`} />
      <div className={`${bar} mt-4 h-4 w-full max-w-md`} />
      <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className={`${bar} h-6`} />
        ))}
      </div>
      <div className={`${bar} mt-9 h-11 w-full`} />
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-24 rounded-xl border border-white/10 bg-white/[0.03]" />
        ))}
      </div>
    </main>
  );
}
