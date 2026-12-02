# Consultas de lectura (`lib/queries/`)

Este documento describe el contrato de las funciones de lectura que alimentan los paneles y las páginas públicas. Las firmas y los tipos exportados son estables: cada squad puede programar contra ellos sin esperar cambios de otro equipo. Los cambios de firma requieren acuerdo entre los squads que consumen y que mantienen el archivo.

## Convenciones

- Cada archivo importa `server-only`; las consultas no se utilizan desde Client Components.
- Las funciones reciben identificadores ya verificados (`judgeId`, `teamId`). El identificador proviene de la sesión (`requireRole`) y nunca de un dato enviado por el cliente.
- Las fechas se devuelven como cadenas ISO 8601. Los resultados son serializables y se pueden pasar como props.
- Un resultado vacío (`[]`, `null`) significa "sin datos todavía". La interfaz debe mostrar un estado vacío (RNF-07) y no un error.
- Las rutas de archivos de entregables (`source.kind === "storage"`) son privadas: se firman con `signedUrl()` de `lib/supabase/storage.ts` al momento de mostrarlas.
- Las importaciones relativas incluyen la extensión `.ts` para que las pruebas con `node --test` puedan cargar los módulos.

## Portal del postulante (`portal.ts`)

| Función | Requisito | Descripción |
|---|---|---|
| `findTeamIdByUserId(userId)` | RF-43 | Equipo del usuario o `null`. |
| `getTeamView(teamId)` | RF-43 | Equipo con integrantes (líder primero) y datos de contacto. |
| `getPortalSummary(teamId, deadline, now?)` | RF-42, RF-44, RF-45 | Equipo, conteo de entregables, plazo y estado de la convocatoria. |
| `listDeliverableReviews(teamId)` | RF-46 | Estado, revisión y observaciones por entregable requerido. |

`getCurrentTeamId()` (`lib/auth/team.ts`) combina `requireRole("POSTULANTE")` con `findTeamIdByUserId`. Redirige sin sesión o con otro rol y devuelve `null` si la cuenta no tiene equipo.

## Panel de jurado (`jury.ts`)

| Función | Requisito | Descripción |
|---|---|---|
| `getActiveRubric()` | RF-31, RF-39 | Rúbrica activa más reciente con sus criterios ordenados. |
| `listAssignedTeams(judgeId, rubricId)` | RF-28 | Equipos asignados con avance de entregables y estado de la evaluación. |
| `getAssignedTeamDetail(judgeId, teamId, rubricId)` | RF-29, RF-30 | Detalle con entregables y evaluación; `null` si el equipo no está asignado. |

## Panel de administración (`admin.ts`)

| Función | Requisito | Descripción |
|---|---|---|
| `getAdminSummary()` | RF-38, RF-40 | Conteos para el inicio de `/admin`. |
| `listRegistrants({ search, page, pageSize })` | RF-40 | Inscritos con contacto; tamaño de página máximo 100. |
| `listDeliverablesForReview({ reviewStatus, search, page, pageSize })` | RF-38 | Entregables subidos con filtro de revisión. |
| `listJudges()` | RF-37 | Jurados con equipos asignados y evaluaciones finalizadas. |
| `listRubrics()` | RF-39 | Rúbricas con criterios. |
| `getRanking(rubricId)` | RF-31 | Promedio del puntaje ponderado por equipo. |

## Contenido público (`public.ts`)

| Función | Requisito | Descripción |
|---|---|---|
| `listTimelineEvents()` | RF-07 a RF-11 | Hitos en el orden definido en el CMS. |
| `listPartners()` | RF-12 a RF-15 | Sponsors y aliados en el orden definido en el CMS. |
| `getHomeContent()` | RF-01 a RF-06 | Bloque del Home validado con Zod, o `null`. |
| `listOrganizers()` | RF-17 | Equipo organizador; dirección de campus primero. |
| `listPastWinners(edition?)` | RF-18 | Ganadores por edición y puesto, con sus integrantes. |

Los modelos `OrganizerProfile`, `PastWinner` y `PastWinnerMember` almacenan el equipo organizador y los ganadores. La lectura es pública y la escritura queda restringida al rol `ADMIN` mediante RLS. Las Server Actions de alta, edición y baja de estos registros están pendientes y se asignan al squad BACK.

## Pruebas

Las pruebas de `tests/queries.test.mjs` se ejecutan contra una base PostgreSQL local con todas las migraciones aplicadas. Se omiten cuando `DATABASE_URL` no apunta a `localhost` o `127.0.0.1`, de modo que nunca escriben en los proyectos de Supabase.

```powershell
$env:DATABASE_URL = "postgresql://postgres@localhost:5432/queries_test"
$env:DIRECT_URL = $env:DATABASE_URL
npx prisma migrate deploy
npm run test:queries
```
