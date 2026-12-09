import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  cumulativeSeries,
  fillDays,
  isBot,
  isTrackablePath,
  isVisitorId,
  limaDay,
  niceMax,
  percentChange,
  weekdayAverages,
} from "../lib/analytics/visits.ts";

test("el día se calcula en hora de Lima, no en UTC", () => {
  // 02:30 UTC del 10 de diciembre sigue siendo 9 de diciembre a las 21:30 en Lima (UTC-5).
  assert.equal(limaDay(new Date("2026-12-10T02:30:00Z")), "2026-12-09");
  assert.equal(limaDay(new Date("2026-12-10T05:00:00Z")), "2026-12-10");
});

test("addDays cruza meses y años", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
});

test("fillDays completa con ceros los días sin visitas y respeta el orden", () => {
  const rows = [{ day: "2026-12-08", count: 3 }, { day: "2026-12-10", count: 5 }];
  assert.deepEqual(fillDays(rows, "2026-12-10", 4), [
    { day: "2026-12-07", count: 0 },
    { day: "2026-12-08", count: 3 },
    { day: "2026-12-09", count: 0 },
    { day: "2026-12-10", count: 5 },
  ]);
});

test("la serie acumulada parte del total previo y nunca disminuye", () => {
  const series = cumulativeSeries(
    [{ day: "a", count: 2 }, { day: "b", count: 0 }, { day: "c", count: 3 }],
    10,
  );
  assert.deepEqual(series.map((row) => row.count), [12, 12, 15]);
});

test("niceMax da un tope entero, múltiplo de 4, que contiene el dato sin exagerar el vacío", () => {
  assert.equal(niceMax(0), 4);
  assert.equal(niceMax(3), 4);
  assert.equal(niceMax(7), 8);
  assert.equal(niceMax(44), 48);
  for (const value of [13, 27, 44, 101, 416, 5000]) {
    const max = niceMax(value);
    assert.equal(max % 4, 0, `${value} -> ${max}`);
    assert.ok(max >= value && max <= value * 1.4, `${value} -> ${max}`);
  }
});

test("solo se registran páginas públicas y visitantes que no son bots", () => {
  assert.equal(isTrackablePath("/"), true);
  assert.equal(isTrackablePath("/registro"), true);
  assert.equal(isTrackablePath("/admin"), false);
  assert.equal(isTrackablePath("/admin/inscripciones"), false);
  assert.equal(isTrackablePath("/login"), false);
  assert.equal(isTrackablePath("/api/track"), false);
  assert.equal(isTrackablePath("registro"), false);
  assert.equal(isTrackablePath(42), false);
  assert.equal(isBot("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36"), false);
  assert.equal(isBot("Googlebot/2.1"), true);
  assert.equal(isBot(null), true);
});

test("el identificador del visitante debe ser un UUID", () => {
  assert.equal(isVisitorId("3b241101-e2bb-4255-8caf-4136c566a962"), true);
  assert.equal(isVisitorId("no-es-uuid"), false);
  assert.equal(isVisitorId(undefined), false);
});

test("el promedio por día de la semana empieza el lunes y divide entre las semanas observadas", () => {
  // 2026-12-07 es lunes.
  const days = [
    { day: "2026-12-07", count: 10 },
    { day: "2026-12-13", count: 4 },
    { day: "2026-12-14", count: 21 },
  ];
  const result = weekdayAverages(days);
  assert.deepEqual(result.map((row) => row.label), ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]);
  assert.equal(result[0].average, 16);
  assert.equal(result[6].average, 4);
  assert.equal(result[1].average, 0);
});

test("la variación porcentual no existe sin una base de comparación", () => {
  assert.equal(percentChange(118, 100), 18);
  assert.equal(percentChange(50, 100), -50);
  assert.equal(percentChange(5, 0), null);
});
