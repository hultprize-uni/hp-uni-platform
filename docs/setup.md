# Setup y flujo de migraciones

## 1. Setup local

```bash
git clone https://github.com/hultprize-uni/hp-uni-platform
cd hp-uni-platform
cp .env.example .env      # completar con las credenciales de hp-uni-dev
npm install               # ejecuta "prisma generate" automáticamente (postinstall)
npm run dev
```

- `.env` **nunca** se commitea (está en `.gitignore`). Solo se versiona `.env.example`.
- Las credenciales de desarrollo apuntan al proyecto **hp-uni-dev**. Nadie usa credenciales de producción en local.

### Variables de base de datos

| Variable       | Puerto | Uso |
|----------------|--------|-----|
| `DATABASE_URL` | 6543 (pooler, `?pgbouncer=true`) | Conexiones de la app en runtime |
| `DIRECT_URL`   | 5432 (directa) | Migraciones de Prisma (`migrate dev`, `migrate deploy`) |

## 2. Entornos

| Entorno | Proyecto Supabase | Comando permitido | Origen de las migraciones |
|---------|-------------------|-------------------|---------------------------|
| Desarrollo | `hp-uni-dev` | `npx prisma migrate dev` | La rama de trabajo |
| Producción | proyecto prod | `npx prisma migrate deploy` | **Solo** lo que ya está en `main` |

## 3. Reglas

1. **No usar `prisma db push` ni SQL directo** para cambiar el esquema, en ningún entorno. Las tablas creadas así no quedan registradas en `_prisma_migrations` y Prisma después pedirá resetear la base.
2. **No editar una migración que ya fue commiteada** (ni su SQL ni su nombre). Si algo está mal, se crea una migración nueva que lo corrige. Editarla cambia su checksum y rompe todas las bases donde ya se aplicó.
3. **Producción solo recibe migraciones que ya estén en `main`**, y siempre con `npx prisma migrate deploy`. Nunca `migrate dev`, `migrate reset` ni `db push` contra producción.
4. Toda migración llega a `main` mediante un Pull Request aprobado.

## 4. Flujo para cambiar el esquema

```bash
# 1. Partir de la rama actualizada
git checkout dev && git pull
git checkout -b feature/mi-cambio

# 2. Editar prisma/schema.prisma

# 3. Crear y aplicar la migración en hp-uni-dev
npx prisma migrate dev --name descripcion_corta

# 4. Commitear schema.prisma + la carpeta nueva de prisma/migrations/
# 5. Abrir el PR
```

Después de que el PR se mergea a `main`, quien despliega ejecuta contra producción:

```bash
npx prisma migrate deploy
```

## 5. Después de un rebase o pull

Si llegaron migraciones nuevas de otros squads:

```bash
npm install                 # regenera el cliente de Prisma (postinstall)
npx prisma migrate dev      # aplica en hp-uni-dev las migraciones pendientes
```

## 6. Diagnóstico

```bash
npx prisma migrate status   # qué migraciones están aplicadas / pendientes
npx prisma validate         # valida schema.prisma
```

### Base sin tabla `_prisma_migrations`

Si las tablas existen pero se crearon con `db push` o SQL directo, primero se verifica que la base coincida con las migraciones:

```bash
npx prisma migrate diff \
  --from-url "$DIRECT_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --script
```

Si imprime `-- This is an empty migration.`, la base coincide con el schema.

Si no hay diferencias, se marca la migración como ya aplicada (no ejecuta SQL, solo la registra):

```bash
npx prisma migrate resolve --applied 20261026234500_init
```

Si hay diferencias, **no** usar `resolve`: hay que corregirlas antes de registrar la migración, o en dev recrear la base desde cero con `npx prisma migrate reset`.

## 7. Autenticación (Supabase Auth)

Usar Node 24 LTS para repetir las pruebas de TypeScript nativo. Las versiones verificadas están en `docs/architecture.md`.

### Variables (sin valores reales)

Mantenerlas en `.env` o `.env.local`, ignorados por Git:

- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto **hp-uni-dev**.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` **o** `NEXT_PUBLIC_SUPABASE_ANON_KEY`:
  clave pública del mismo proyecto. Se conserva compatibilidad con el nombre antiguo;
  si ambas tienen valor se prioriza publishable.
- `SUPABASE_SERVICE_ROLE_KEY`: solo servidor, necesaria para alta de jurados (`RF-37`).
  Obtenerla por canal privado desde las API keys de DEV, nunca pegarla en chat ni usar `NEXT_PUBLIC_`.
- `DATABASE_URL` y `DIRECT_URL`: conexión Prisma a la base de datos PostgreSQL de DEV.

### Verificaciones en el panel de desarrollo

1. Abrir explícitamente **hp-uni-dev**.
2. Authentication → Users: localizar las cuentas de prueba `ADMIN` y `JURADO` y confirmar
   que están habilitadas/confirmadas. Compartir sus credenciales solo por el canal privado acordado.
3. Verificar `app_metadata.role` en mayúsculas y en español (`ADMIN`, `JURADO`, `POSTULANTE`).
   Nunca usar `user_metadata` para permisos.
4. Crear o facilitar cuentas DEV adicionales sin rol, con rol desconocido y `POSTULANTE`
   para pruebas. No quitar el rol al único `ADMIN` disponible; conservar una cuenta de recuperación.
5. Authentication → URL Configuration: Site URL local habitual `http://localhost:3000`;
   Redirect URLs para localhost y el preview de dev.
6. Protección contra contraseñas filtradas (*Leaked Password Protection*): en Supabase Auth (Authentication → Attack Protection / Providers → Email), esta función requiere el plan **Pro** de Supabase. En el plan gratuito (*Free Tier*) permanece desactivada y se registra en la Issue #14 como excepción conocida de entorno.

### Pruebas locales

```bash
npx prisma generate
npm run test:auth
npm run lint
npm run build
npm run typecheck
npm run start -- --hostname 127.0.0.1 --port 3101
```

En otra terminal: `npm run test:auth:http`.
Para las pruebas de navegador automatizadas con Playwright/Edge: `npm run test:auth:browser`.
Capturas locales en `.auth-artifacts/` (ignoradas por Git).

Para probar `ADMIN` y `JURADO` simultáneamente de forma manual, usar perfiles separados o navegadores distintos: ventanas incógnitas del mismo navegador pueden compartir sesión. No guardar credenciales en scripts versionados.

## 8. Seguridad de datos (RLS y Storage)

- Todas las tablas de `public` tienen Row Level Security activo. Una migración que crea una tabla debe incluir en el mismo PR sus políticas y sus grants.
- Prisma se conecta con el rol propietario de la base, que omite RLS. Las políticas protegen la Data API (`anon` y `authenticated`); la autorización de la aplicación se aplica en el servidor con `requireRole`.
- Las funciones auxiliares de las políticas residen en el esquema `private`, que no se expone en la Data API.

| Rol | Acceso mediante la Data API |
|---|---|
| `anon` | Lectura de `timeline_events`, `partners` y `site_content` |
| `POSTULANTE` | Datos propios, equipo propio y entregables del equipo sin campos de revisión |
| `JURADO` | Rúbricas, equipos asignados y sus entregables, y evaluaciones propias, editables mientras la etapa está abierta |
| `ADMIN` | Acceso completo |

Buckets de Storage: `deliverables` (privado, PDF o DOCX de hasta 10 MB) y `partners` (público, imágenes de hasta 2 MB). Solo el servidor escribe en ellos.

Para verificar las políticas contra una base de desarrollo (los datos de prueba se revierten):

```bash
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f tests/rls/policies.test.sql
```

## 9. Datos de ejemplo (desarrollo)

El script `prisma/seed.mjs` carga datos ficticios para probar los paneles: el bloque del Home, cuatro hitos del cronograma, tres aliados, organizadores, ganadores de 2026 y tres equipos con integrantes y entregables. Los registros usan identificadores con prefijo `seed-` y el script es idempotente.

```powershell
$env:SEED_TARGET = "development"
npm run db:seed
```

- El script se cancela si `SEED_TARGET` no es `development` o si `NODE_ENV` es `production`. No debe ejecutarse contra el proyecto de producción.
- Para vincular cuentas de Supabase Auth existentes, definir `SEED_ADMIN_USER_ID` y `SEED_ADMIN_EMAIL` (administrador), y `SEED_JUDGE_USER_ID` y `SEED_JUDGE_EMAIL` (jurado). El UUID corresponde al identificador del usuario en Auth. El jurado queda asignado a los tres equipos de ejemplo en la semifinal, que queda abierta.
- Los integrantes ficticios no tienen cuenta en Auth y no pueden iniciar sesión.
- Los archivos PDF de los entregables de ejemplo no existen en Storage; solo la fila de la base de datos.

## 10. Limpieza programada de entregables

La ruta `/api/cron/cleanup-deliverables` elimina los objetos huérfanos del bucket de entregables (ver `docs/Fullstack/Sprint2_Entregables.md`). Vercel la invoca una vez al día según `vercel.json`.

- Definir `CRON_SECRET` en las variables de entorno de Vercel, con al menos 16 caracteres y sin saltos de línea. Sin esta variable la ruta responde 401 y no limpia nada.
- Para comprobar el resultado sin borrar, invocar la ruta con `?dryRun=1` y el encabezado `Authorization: Bearer <CRON_SECRET>`.
- La variable no se define en `.env` local, salvo para probar la ruta.
