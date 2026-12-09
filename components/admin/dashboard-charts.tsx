import { niceMax, type DayCount } from "@/lib/analytics/visits";

// Gráficos del dashboard dibujados con HTML y SVG, sin dependencias. Los textos son HTML para que no se
// encojan en pantallas pequeñas; cada gráfico incluye una tabla para lectores de pantalla.

const weekday = new Intl.DateTimeFormat("es-PE", { weekday: "short", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });
const dateOf = (day: string) => new Date(`${day}T00:00:00Z`);
const clean = (text: string) => text.replace(".", "");

function Axis({ max, children }: { max: number; children: React.ReactNode }) {
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((fraction) => Math.round(max * fraction));
  return (
    <div className="grid grid-cols-[2.5rem_1fr] gap-x-3">
      <div aria-hidden="true" className="relative h-56 text-right text-xs tabular-nums text-white/50">
        {ticks.map((tick, index) => (
          <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 25}%` }}>
            {tick}
          </span>
        ))}
      </div>
      <div className="relative h-56">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[0, 25, 50, 75, 100].map((top) => (
            <div key={top} className="absolute inset-x-0 border-t border-white/10" style={{ top: `${top}%` }} />
          ))}
        </div>
        {children}
      </div>
    </div>
  );
}

function SrTable({ caption, rows, unit }: { caption: string; rows: DayCount[]; unit: string }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Día</th>
          <th scope="col">{unit}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.day}>
            <th scope="row">{dayMonth.format(dateOf(row.day))}</th>
            <td>{row.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Barras: visitantes por día. El día más reciente (hoy) se destaca en rosa. */
export function VisitsBarChart({ data }: { data: DayCount[] }) {
  const max = niceMax(Math.max(...data.map((row) => row.count), 0));
  return (
    <figure>
      <Axis max={max}>
        <div className="absolute inset-0 grid items-end gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          {data.map((row, index) => {
            const today = index === data.length - 1;
            const height = (row.count / max) * 100;
            return (
              <div key={row.day} className="relative flex h-full items-end justify-center">
                <div
                  className={`w-full min-w-0 max-w-14 transition-[height] duration-700 ease-out motion-reduce:transition-none ${
                    today ? "bg-brand-pink" : "bg-brand-cyan/70"
                  } ${row.count === 0 ? "h-px opacity-40" : ""}`}
                  style={row.count === 0 ? undefined : { height: `${height}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -translate-y-1.5 text-xs font-medium tabular-nums text-white/85"
                  style={{ bottom: `${height}%` }}
                >
                  {row.count > 0 ? row.count : ""}
                </span>
              </div>
            );
          })}
        </div>
      </Axis>
      <div aria-hidden="true" className="grid grid-cols-[2.5rem_1fr] gap-x-3">
        <span />
        <div className="mt-2 grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          {data.map((row, index) => (
            <p key={row.day} className={`text-center text-xs leading-4 ${index === data.length - 1 ? "text-white" : "text-white/55"}`}>
              <span className="block capitalize">{clean(weekday.format(dateOf(row.day)))}</span>
              <span className="block tabular-nums text-white/40">{dateOf(row.day).getUTCDate()}</span>
            </p>
          ))}
        </div>
      </div>
      <SrTable caption="Visitantes por día durante la última semana" rows={data} unit="Visitantes" />
    </figure>
  );
}

/** Ojiva: visitantes únicos acumulados. Nunca desciende; la pendiente muestra cuándo crece el interés. */
export function GrowthChart({ data }: { data: DayCount[] }) {
  const peak = data[data.length - 1]?.count ?? 0;
  const max = niceMax(peak);
  const x = (index: number) => (data.length === 1 ? 50 : (index / (data.length - 1)) * 100);
  const y = (value: number) => 100 - (value / max) * 100;
  const line = data.map((row, index) => `${x(index)},${y(row.count)}`).join(" ");
  const area = `0,100 ${line} 100,100`;
  const labelEvery = Math.ceil(data.length / 6);
  return (
    <figure>
      <Axis max={max}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          <polygon points={area} className="fill-brand-pink/15" />
          <polyline
            points={line}
            fill="none"
            className="stroke-brand-pink"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 bg-brand-pink"
          style={{ left: "100%", top: `${y(peak)}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute right-3 -translate-y-full pb-2 text-sm font-semibold tabular-nums text-white"
          style={{ top: `${y(peak)}%` }}
        >
          {peak}
        </span>
      </Axis>
      <div aria-hidden="true" className="grid grid-cols-[2.5rem_1fr] gap-x-3">
        <span />
        <div className="relative mt-2 h-4">
          {data.map((row, index) =>
            index % labelEvery === 0 || index === data.length - 1 ? (
              <span
                key={row.day}
                className="absolute whitespace-nowrap text-xs text-white/55"
                style={{
                  left: `${x(index)}%`,
                  transform: index === 0 ? "none" : index === data.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {clean(dayMonth.format(dateOf(row.day)))}
              </span>
            ) : null,
          )}
        </div>
      </div>
      <SrTable caption="Visitantes únicos acumulados durante los últimos 30 días" rows={data} unit="Visitantes acumulados" />
    </figure>
  );
}
