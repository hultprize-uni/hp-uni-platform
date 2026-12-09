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
