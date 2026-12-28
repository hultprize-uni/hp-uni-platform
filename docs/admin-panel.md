# Panel de administración

El panel vive en `/admin` y solo admite sesiones con rol `ADMIN`. La pestaña disponible es **Inscripciones**
(`/admin/inscripciones`); Dashboard, Entregables y Scoring figuran como próximamente.

## Flujo de revisión

1. Cada inscripción desde la landing crea un equipo en estado `PENDIENTE` y envía a cada integrante un correo con el
   enlace de la comunidad de WhatsApp. Si ese correo falla, la inscripción se conserva.
   En las individuales indica el plazo para armar equipo por cuenta propia (`SELF_TEAM_DEADLINE`, en
   `lib/matchmaking/proposal.ts`); el plazo es informativo y no bloquea la página `/formar-equipo`.
2. Desde la lista o desde el detalle, la directiva acepta o rechaza el equipo.
3. Rechazar solicita confirmación y es reversible: un equipo rechazado puede volver a aceptarse.
4. Al aceptar, todo el equipo recibe el aviso de admisión, con la indicación de esperar el grupo de WhatsApp por
   equipo. Solo quien lidera recibe el usuario, una contraseña temporal y el enlace del portal. Las inscripciones
   individuales siguen el mismo paso una vez formado su equipo. Si algún envío falla, el estado no cambia y la acción se puede repetir.
5. El detalle de un equipo aceptado permite reenviar las credenciales a quien lidera.

## Acceso

El inicio de sesión (`/login`) acepta el correo o el código UNI. El código se resuelve únicamente a cuentas con
rol `ADMIN` o `JURADO`; un código desconocido produce el mismo mensaje genérico que una contraseña incorrecta.

## Configuración necesaria

- Aplicar la migración `20261209120000_team_review_status` (`npx prisma migrate deploy`).
- Definir en el servidor `GMAIL_USER` y `GMAIL_APP_PASSWORD`. La segunda es una contraseña de aplicación de
  Google, que requiere verificación en dos pasos. Nunca se expone al cliente.
- Opcionalmente, `NEXT_PUBLIC_WHATSAPP_GROUP_URL` y `NEXT_PUBLIC_SITE_URL` para los enlaces del correo.

## Alta de las cuentas de la directiva

1. Crear `admins.local.json` en la raíz (el archivo está ignorado por Git) con una lista de objetos
   `{ "name", "email", "universityCode" }`.
2. Definir `ADMIN_INITIAL_PASSWORD` (mínimo 12 caracteres) junto con las variables de Supabase y de base de datos.
3. Ejecutar `npm run db:admins` para un simulacro y `npm run db:admins -- --apply` para crear las cuentas.
4. Rotar la contraseña inicial una vez que cada integrante haya ingresado.

## Pruebas

`npm run test:admin` cubre las reglas de revisión, el correo de credenciales y la validación del inicio de sesión.
