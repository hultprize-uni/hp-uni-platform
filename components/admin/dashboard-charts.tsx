import { niceMax, type DayCount } from "@/lib/analytics/visits";

// Gráficos de Métricas dibujados con HTML y SVG, sin dependencias. Los textos son HTML para que no se encojan en
// pantallas pequeñas; cada gráfico muestra el valor al pasar el cursor e incluye una tabla para lectores de pantalla.

const dayMonth = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });
const label = (day: string) => dayMonth.format(new Date(`${day}T00:00:00Z`)).replace(".", "");

function SrTable({ caption, head, rows }: { caption: string; head: [string, string]; rows: [string, number][] }) {
  // El contenedor es el que se oculta: una tabla no respeta el ancho de 1 px y desbordaría la página.
  return (
    <div className="sr-only">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{head[0]}</th>
          <th scope="col">{head[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}

/** Ojiva: visitantes únicos acumulados. Nunca desciende; la pendiente muestra cuándo crece el interés. */
export function GrowthChart({ data }: { data: DayCount[] }) {
  const peak = data[data.length - 1]?.count ?? 0;
  const max = niceMax(peak);
  const x = (index: number) => (data.length === 1 ? 50 : (index / (data.length - 1)) * 100);
  const y = (value: number) => 100 - (value / max) * 100;
  const line = data.map((row, index) => `${x(index)},${y(row.count)}`).join(" ");
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0].map(Math.round);
  const labelEvery = Math.ceil(data.length / 5);
  const step = 100 / Math.max(data.length - 1, 1);
  return (
    <figure>
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2">
        <div aria-hidden="true" className="relative h-56 text-right text-xs tabular-nums text-white/55">
          {ticks.map((tick, index) => (
            <span key={index} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 25}%` }}>
              {tick.toLocaleString("es-PE")}
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="relative mr-1 h-56">
          {[0, 25, 50, 75, 100].map((top) => (
            <div key={top} className="absolute inset-x-0 border-t border-white/[0.08]" style={{ top: `${top}%` }} />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id="growth-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ea4899" stopOpacity="0.32" />
                <stop offset="1" stopColor="#ea4899" stopOpacity="0.03" />
              </linearGradient>
            </defs>
            <polygon points={`0,100 ${line} 100,100`} fill="url(#growth-area)" />
            <polyline points={line} fill="none" stroke="#ea4899" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-pink ring-2 ring-(--hp-panel)"
            style={{ left: "100%", top: `${y(peak)}%` }}
          />
          {data.map((row, index) => (
            <div
              key={row.day}
              className="group absolute inset-y-0 -translate-x-1/2"
              style={{ left: `${x(index)}%`, width: `${step}%` }}
            >
              <span className="absolute inset-y-0 left-1/2 hidden w-px bg-white/35 group-hover:block" />
              <span
                className="absolute left-1/2 hidden size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white group-hover:block"
                style={{ top: `${y(row.count)}%` }}
              />
              <span
                className={`pointer-events-none absolute top-1 z-10 hidden whitespace-nowrap rounded bg-(--hp-raised) px-2 py-1 text-xs tabular-nums shadow-lg group-hover:block ${
                  index > data.length / 2 ? "right-1/2 mr-2" : "left-1/2 ml-2"
                }`}
              >
                {label(row.day)}: <strong>{row.count.toLocaleString("es-PE")}</strong>
              </span>
            </div>
          ))}
        </div>
        <span />
        <div aria-hidden="true" className="relative mr-1 mt-2 h-4">
          {data.map((row, index) => {
            const last = index === data.length - 1;
            if (!(last || (index % labelEvery === 0 && data.length - 1 - index >= labelEvery / 2))) return null;
            // En pantallas estrechas solo caben la primera fecha, una intermedia y la última.
            const narrow = last || index === 0 || index === labelEvery * 2;
            return (
              <span
                key={row.day}
                className={`absolute whitespace-nowrap text-xs text-white/55 ${narrow ? "" : "hidden sm:block"}`}
                style={{ left: `${x(index)}%`, transform: index === 0 ? "none" : last ? "translateX(-100%)" : "translateX(-50%)" }}
              >
                {label(row.day)}
              </span>
            );
          })}
        </div>
      </div>
      <SrTable
        caption="Visitantes únicos acumulados durante los últimos 30 días"
        head={["Día", "Visitantes acumulados"]}
        rows={data.map((row) => [label(row.day), row.count])}
      />
    </figure>
  );
}

/** Barras de lunes a domingo; el día con más visitas se destaca en rosa. */
export function WeekdayChart({ data }: { data: { label: string; average: number }[] }) {
  const top = Math.max(...data.map((row) => row.average), 0);
  return (
    <figure>
      <div aria-hidden="true" className="grid h-64 grid-cols-7 gap-1.5 sm:gap-2.5">
        {data.map((row) => {
          const peak = top > 0 && row.average === top;
          return (
            <div key={row.label} title={`${row.label}: ${row.average} visitantes en promedio`} className="group flex flex-col items-center">
              <div className="flex w-full flex-1 flex-col justify-end">
                <span className={`mb-1 text-center text-xs tabular-nums ${peak ? "font-semibold text-white" : "text-white/65"}`}>
                  {row.average.toLocaleString("es-PE")}
                </span>
                <div
                  className={`w-full rounded-t transition-[filter] group-hover:brightness-125 ${peak ? "bg-brand-pink" : "bg-(--hp-bar)"}`}
                  style={{ height: top > 0 ? `max(2px, ${(row.average / top) * 85}%)` : "2px" }}
                />
              </div>
              <span className={`mt-2 text-xs ${peak ? "text-white" : "text-white/55"}`}>{row.label}</span>
            </div>
          );
        })}
      </div>
      <SrTable
        caption="Promedio de visitantes por día de la semana en las últimas cuatro semanas"
        head={["Día", "Visitantes en promedio"]}
        rows={data.map((row) => [row.label, row.average])}
      />
    </figure>
  );
}
