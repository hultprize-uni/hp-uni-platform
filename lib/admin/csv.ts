// Archivos CSV de las exportaciones del panel. Lógica pura.

export type CsvValue = string | number | null | undefined;

/**
 * Una celda que empieza con =, +, -, @, tabulador o retorno se interpreta como fórmula en las hojas de cálculo.
 * Los textos escritos por los participantes se neutralizan con un apóstrofo inicial.
 */
function cell(value: CsvValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Texto CSV con marca de orden de bytes, para que Excel reconozca las tildes. */
export function toCsv(headers: string[], rows: CsvValue[][]): string {
  return `\uFEFF${[headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}

export function csvResponse(fileName: string, content: string): Response {
  return new Response(content, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
