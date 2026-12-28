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

## Contenido (CMS)

El CMS vive en `/admin/cms` y agrupa el contenido público por frecuencia de cambio y por su lugar en la web. La
distribución se define en `components/admin/cms/sections.ts`, de donde la toman el menú lateral y la página de inicio
del CMS.

| Grupo | Sección | Contenido |
|---|---|---|
| Edición en curso | Cronograma | Hitos con fechas y foto, hito del Bootcamp y textos de la sección. |
| Edición en curso | Bootcamp | Sesiones, ponentes y enlace de Luma. |
| Edición en curso | Alianzas | Patrocinadores y comunidades, con sus logos. |
| Página de inicio | Portada | Inscripciones y fecha de cierre, mensaje, botones, fotos del carrusel y vista previa en Google y redes. |
| Página de inicio | Presentación | Tres escenas, qué es Hult Prize y competencia global. |
| Página de inicio | Nosotros | Capítulo UNI, hitos, galería, ganadores y edición que se muestra. |
| Página de inicio | Participar | Requisitos, ODS, búsqueda de equipo y grupo de WhatsApp. |
| Página de inicio | Equipo y contacto | Personas de la organización y correo de contacto. |
| Página de inicio | Preguntas y cierre | Preguntas frecuentes, mensaje final y pie de página. |

- Los textos se editan en la misma página y cada bloque se guarda por separado: la acción conserva los campos que el
  formulario no incluye.
- Las piezas repetidas (fotos, pasos, preguntas, personas, sesiones, hitos y alianzas) se editan en un diálogo. La
  cantidad mínima y máxima de cada lista de la landing se define en `EDITORIAL_CARDS` (`lib/cms/landing-editorial.ts`);
  las tres escenas son fijas porque cada una enlaza a una página concreta.
- El correo de contacto, el grupo de WhatsApp y la fecha de cierre se leen con `getContactInfo()` y se aplican también a
  los correos, la inscripción y la política de privacidad. Las variables `NEXT_PUBLIC_CONTACT_EMAIL`,
  `NEXT_PUBLIC_WHATSAPP_GROUP_URL` y `NEXT_PUBLIC_REGISTRATION_CLOSE_ISO` son solo el valor inicial: dejan de tener
  efecto cuando se guarda por primera vez cualquier texto de la landing.
- Permanecen en el código el menú de navegación, los logos, los 17 ODS (textos oficiales de la ONU) y el contenido propio
  de `/sponsors`.
- La migración `20261228120000_editable_team_and_milestone_photos` se aplica antes de desplegar el código que la usa.
- Cada guardado compara la versión del contenido y rechaza el cambio si otra persona lo modificó antes. En el
  cronograma esta comprobación solo cubre el orden de los hitos, y en las alianzas y el equipo no se aplica.
- Las rutas anteriores (`/admin/inicio`, `/admin/ganadores`, entre otras) redirigen a su nueva ubicación desde
  `next.config.ts`.
