// Formatos de fecha del panel, siempre en hora de Lima.
const TIME_ZONE = "America/Lima";
const shortDate = new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric", timeZone: TIME_ZONE });
const longDateTime = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

export const formatDate = (iso: string): string => shortDate.format(new Date(iso));
export const formatDateTime = (iso: string): string => longDateTime.format(new Date(iso));

const dayShort = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });
const dateTimeShort = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIME_ZONE,
});

/** Día calendario AAAA-MM-DD en formato corto, por ejemplo "9 dic". */
export const formatDay = (day: string): string => dayShort.format(new Date(`${day}T00:00:00Z`)).replace(".", "");
export const formatShortDateTime = (iso: string): string => dateTimeShort.format(new Date(iso)).replace(".", "");

const dayMonthLima = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: TIME_ZONE });

/** Fecha sin año para las columnas estrechas, por ejemplo "8 dic". */
export const formatDayMonth = (iso: string): string => dayMonthLima.format(new Date(iso)).replace(".", "");
