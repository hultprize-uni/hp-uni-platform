# Workflow Squad 4 — Fullstack
## Sprint 4: Protección del registro público y confirmación de inscripción (Issue `#31`)

**Integrantes:** Leonel Cruzado, Adriano Navarro  
**Rama:** `feature/registration-protection`  
**Requerimientos:** `RF-20`, `RF-23`, `RNF-03`  
**Referencias:** `#3`, `#15`, `#30`, `#31`

---

## 1. Decisión sobre la apertura de `/registro`

### Decisión
`/registro` permanece **cerrado por defecto** hasta que la organización confirme y habilite la convocatoria oficial. Cuando está cerrado, tanto la vista (`app/registro/page.tsx`) como la Server Action (`registerTeamAction`) bloquean nuevas inscripciones para evitar la creación no controlada de cuentas en Supabase Auth.

### Cómo operar el interruptor (orden de precedencia)
Implementado en `lib/registration/access.ts` y `lib/registration/status.ts`:

1. **Variable de entorno `REGISTRATION_OPEN`** *(máxima prioridad)*:
   - `"false"` / `"0"`: fuerza el cierre inmediato de `/registro` (interruptor de emergencia o pre-convocatoria).
   - `"true"` / `"1"`: habilita el formulario, sujeto a la fecha de cierre.
2. **CMS (`SiteContent["home"].registrationOpen`)** *(si `REGISTRATION_OPEN` está vacía)*:
   - Permite a un administrador abrir o cerrar `/registro` sin desplegar desde `/admin`.
3. **Valor por defecto**:
   - Si no existe `REGISTRATION_OPEN` ni registro en `SiteContent`, `/registro` permanece **cerrado** (`NOT_OPENED_YET`).
4. **Fecha límite (`NEXT_PUBLIC_REGISTRATION_CLOSE_ISO`)**:
   - Aunque el interruptor esté abierto, si la fecha ISO configurada ya pasó, `/registro` se cierra automáticamente (`DEADLINE_PASSED`).

---

## 2. Protección anti-abuso (Límite de envíos)

Implementado en `lib/registration/rate-limit.ts` y aplicado al inicio de `registerTeamAction`:

- Se identifica al cliente por IP (`x-forwarded-for` o `x-real-ip`) antes de ejecutar validaciones pesadas, Prisma o Supabase Auth.
- **Límite por defecto:** `5` intentos cada `15 minutos` (`900000 ms`) por IP.
- **Variables opcionales:** `REGISTRATION_RATE_LIMIT_MAX` y `REGISTRATION_RATE_LIMIT_WINDOW_MS`.
- **Respuesta ante exceso:** retorna `ActionResult` con `success: false` y el tiempo estimado de espera en minutos, sin crear cuentas ni registros.
- El almacenamiento usa la interfaz `RateLimitStore` (por defecto `InMemoryRateLimitStore`), lista para reemplazarse por un store distribuido (ej. Redis/Upstash) si se requiere escalar entre múltiples instancias serverless.

---

## 3. Correo de confirmación de inscripción (`RF-23`)

Implementado en `lib/registration/confirmation-email.ts` y `lib/registration/confirmation-provider.ts`:

- `sendRegistrationConfirmation(input, provider)` envía el correo de confirmación a cada integrante del equipo (deduplicando correos) detrás de la interfaz inyectable `RegistrationEmailProvider`.
- **Implementación de prueba:** `createTestRegistrationEmailProvider()` captura los mensajes en memoria para pruebas unitarias.
- **Proveedor de servidor (`getRegistrationEmailProvider`):**
  - Si `GMAIL_USER` y `GMAIL_APP_PASSWORD` están configurados (`lib/email/mailer.ts`), envía el correo real por SMTP.
  - Si aún no hay SMTP configurado en el entorno, registra `[REGISTRATION_CONFIRMATION_SKIPPED]` sin interrumpir el registro.
- **Resiliencia:** el envío de correo ocurre después de persistir el equipo y es no bloqueante; si el transporte falla, se registra `[REGISTER_TEAM_CONFIRMATION_FAILED]` y la inscripción guardada en BD se mantiene válida.

---

## 4. Procedimiento operativo ante `REGISTER_TEAM_RECONCILIATION_REQUIRED`

### ¿Cuándo ocurre?
En `lib/registration/team-registration-service.ts`, el registro primero crea los usuarios en Supabase Auth (`auth.users`) para obtener sus UUIDs y luego persiste `Team` + `User` en PostgreSQL mediante Prisma. Si falla la creación de algún usuario posterior o la escritura en Prisma, el servicio ejecuta un `rollback()` eliminando los usuarios recién creados en Auth.

`REGISTER_TEAM_RECONCILIATION_REQUIRED` solo ocurre si **falla la transacción y además falla el `rollback()` en Supabase Auth**, dejando potencialmente uno o más usuarios huérfanos en `auth.users` sin su fila correspondiente en `public."User"`.

### Qué ve el postulante
El usuario recibe el mensaje:
> *"No pudimos confirmar tu inscripción. No vuelvas a enviarla: escríbenos para revisarla."*

### Paso a paso para soporte / Squad BD
1. **Localizar el incidente en logs** (Vercel / servidor): buscar `[REGISTER_TEAM_RECONCILIATION_REQUIRED]` y anotar la marca de tiempo (`timestamp`) y `memberCount`.
2. **Identificar cuentas huérfanas en Supabase** (SQL Editor con rol de servicio):
   ```sql
   SELECT a.id, a.email, a.created_at, a.raw_app_meta_data->>'role' AS role
   FROM auth.users a
   LEFT JOIN public."User" u ON u.id = a.id
   WHERE u.id IS NULL
     AND a.raw_app_meta_data->>'role' = 'POSTULANTE'
   ORDER BY a.created_at DESC
   LIMIT 20;
   ```
3. **Confirmar que no exista un `Team` parcial** para esos correos:
   ```sql
   SELECT t.id, t.name, u.email
   FROM public."Team" t
   JOIN public."User" u ON u."teamId" = t.id
   WHERE u.email IN ('correo1@uni.pe', 'correo2@uni.pe');
   ```
4. **Eliminar los usuarios huérfanos en Supabase Auth** (desde *Authentication → Users* en el Dashboard de Supabase o mediante `supabase.auth.admin.deleteUser(id)`), únicamente para los IDs confirmados sin fila en `public."User"`.
5. **Confirmar con el postulante:** responder al equipo confirmando que la limpieza se completó y que ya puede volver a enviar su inscripción en `/registro`.

---

## 5. Archivos del cambio

| Archivo | Propósito |
|---|---|
| `lib/registration/access.ts` | Regla pura de apertura/cierre de `/registro` (`resolveRegistrationStatus`). |
| `lib/registration/status.ts` | Consulta de servidor combinando env, CMS y fecha de cierre (`getRegistrationStatus`). |
| `lib/registration/rate-limit.ts` | Rate limiter por IP con `RateLimitStore` inyectable e `InMemoryRateLimitStore`. |
| `lib/registration/confirmation-email.ts` | `sendRegistrationConfirmation`, plantilla HTML/texto y `createTestRegistrationEmailProvider`. |
| `lib/registration/confirmation-provider.ts` | Adaptador de servidor conectado a `lib/email/mailer.ts` con fallback seguro. |
| `lib/actions/team-registration.ts` | Integra interruptor, rate limit, envío de confirmación y log estructurado de reconciliación. |
| `app/registro/page.tsx` | Muestra estado cerrado cuando `getRegistrationStatus().open` es `false`. |
| `tests/registration-protection.test.mjs` | Pruebas unitarias de interruptor, rate limit y confirmación inyectable. |
| `.env.example` | Variables `REGISTRATION_OPEN`, `REGISTRATION_RATE_LIMIT_MAX`, `REGISTRATION_RATE_LIMIT_WINDOW_MS`. |
