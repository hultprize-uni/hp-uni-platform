# Bot de WhatsApp

El bot responde consultas sobre el concurso en un chat individual de WhatsApp. Usa la API oficial de Meta (Cloud API)
y el modelo Gemini 3.5 Flash-Lite de Google, con Gemini 3.1 Flash-Lite de respaldo. No consulta inscripciones, equipos,
entregas ni puntajes.

## Funcionamiento

1. Meta envía cada mensaje a `POST /api/whatsapp`. La ruta valida la firma, registra el mensaje y responde 200.
2. Después de responder, el servidor reúne la información y consulta al modelo.
3. La respuesta se envía a la persona y se guarda junto a la consulta.

| Archivo | Responsabilidad |
|---|---|
| `lib/bot/whatsapp.ts` | Firma, lectura del webhook y envío de mensajes |
| `lib/bot/connection.ts` | Estado y registro del número en Meta |
| `lib/bot/respond.ts` | Reglas: pausa, límites, mensajes sin texto y fallas |
| `lib/bot/knowledge.ts` | Esquema y texto inicial de la información |
| `lib/bot/context.ts` | Lectura de la información y de los datos de la web |
| `lib/bot/prompt.ts` | Instrucciones del modelo |
| `lib/bot/answer.ts` | Consulta al modelo |
| `lib/bot/handle.ts` | Registro, historial y conexión de las piezas anteriores |

## Información que usa

El modelo recibe el texto completo en cada consulta; no hay entrenamiento ni carga de archivos.

- **Texto de la directiva:** se edita en `/admin/bot`. Es texto libre, sin formato obligatorio. Un cambio rige desde el
  siguiente mensaje. Mientras no se guarde, se muestra el texto inicial de `lib/bot/knowledge.ts` con el bot en pausa.
- **Datos de la web:** sesiones del bootcamp, cronograma, estado de las inscripciones y canales de contacto. Se leen del
  CMS, por lo que no se repiten en el texto.

Se recomienda listar los datos sin definir en la sección "DATOS AÚN POR CONFIRMAR": el bot indica que están pendientes en
lugar de suponerlos. La página también muestra las consultas que no pudo responder y permite probar el texto sin guardarlo.

## Puesta en marcha

Los pasos 1 a 5 no requieren el número definitivo: Meta asigna uno de prueba, que solo escribe a teléfonos autorizados.

### 1. Base de datos

Aplicar la migración `20261227120000_bot_messages` con `npx prisma migrate deploy`, primero en `hp-uni-dev` y en
producción una vez fusionada en `main` (ver `docs/setup.md`). Sin la tabla, `/admin/bot` y el webhook fallan.

### 2. App de Meta

1. Crear una app en [Meta for Developers](https://developers.facebook.com/apps) con el caso de uso de WhatsApp y
   asociarla al portafolio comercial de la organización.
2. En la configuración básica, indicar `https://www.hultprizeuni.org/privacidad` como política de privacidad.
3. En la configuración del negocio, crear un usuario del sistema, asignarle la app y la cuenta de WhatsApp, y generar un
   token con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`.

### 3. Variables

Definir en Vercel, en el entorno de producción, y volver a desplegar. No se comparten por chat ni se guardan en el
repositorio.

| Variable | Origen |
|---|---|
| `WHATSAPP_ACCESS_TOKEN` | Token del usuario del sistema. El token temporal del panel vence pronto. |
| `WHATSAPP_PHONE_NUMBER_ID` | Identificador del número en el panel de WhatsApp; no es el número de teléfono |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Identificador de la cuenta de WhatsApp Business, en el mismo panel |
| `WHATSAPP_APP_SECRET` | Configuración de la app, sección básica |
| `WHATSAPP_VERIFY_TOKEN` | Texto aleatorio propio |
| `GEMINI_API_KEY` | Clave de [Google AI Studio](https://aistudio.google.com/api-keys), creada con la cuenta de la organización en un proyecto sin facturación |
| `CRON_SECRET` | Texto aleatorio propio; lo comparten las demás tareas programadas |

### 4. Webhook

En la configuración de WhatsApp de la app, indicar `https://www.hultprizeuni.org/api/whatsapp` y el mismo
`WHATSAPP_VERIFY_TOKEN`, y suscribir el campo `messages`. Meta verifica la dirección en ese momento, por lo que las
variables ya deben estar desplegadas. Después, publicar la app: en modo de desarrollo Meta no envía todos los mensajes.

### 5. Información

Revisar el texto en `/admin/bot`, probar algunas consultas y guardar. Conviene dejar el bot en pausa hasta conectar el
número definitivo.

### 6. Número definitivo

1. Comprobar que el número recibe SMS o llamadas y que no tiene una cuenta de WhatsApp ni de WhatsApp Business. Si la
   tiene, eliminarla primero.
2. Agregarlo en el Administrador de WhatsApp de Meta, con el nombre visible, y verificarlo con el código recibido.
3. Reemplazar `WHATSAPP_PHONE_NUMBER_ID` en Vercel y volver a desplegar. Si el número quedó en otra cuenta de WhatsApp,
   reemplazar también `WHATSAPP_BUSINESS_ACCOUNT_ID` y asignar esa cuenta al usuario del sistema.
4. En `/admin/bot`, sección Conexión, escribir un PIN de 6 dígitos y elegir "Conectar número". Guardar el PIN en un
   lugar compartido por la directiva. Meta admite 10 registros cada 72 horas.
5. Marcar "Bot activo", guardar y enviar una consulta desde otro teléfono.

Después de la verificación, el chip no necesita permanecer en un teléfono, pero la línea debe seguir activa. El número
no puede usarse a la vez en la aplicación de WhatsApp.

## Costos

- **WhatsApp:** Meta entrega gratis 1000 respuestas al mes por número y cobra las siguientes. Sin un método de pago en
  la cuenta, deja de entregarlas al superar ese límite.
- **Gemini:** el nivel gratuito no se cobra. El 29 de diciembre de 2026 admitía, por modelo, 15 consultas por minuto y
  500 al día. El cupo es por proyecto, se renueva a medianoche del Pacífico y Google puede cambiarlo; el vigente figura
  en [AI Studio](https://aistudio.google.com/rate-limit). Al agotarse el del modelo principal responde el de respaldo.
  Activar la facturación del proyecto lo pasa al nivel de pago.

## Diagnóstico

| Situación | Revisión |
|---|---|
| Meta no acepta la dirección del webhook | Variables definidas y desplegadas; `WHATSAPP_VERIFY_TOKEN` idéntico en ambos lados |
| No llegan mensajes | App publicada, campo `messages` suscrito y número conectado en `/admin/bot` |
| El webhook responde 401 | `WHATSAPP_APP_SECRET` corresponde a la misma app |
| Llegan mensajes sin respuesta | Registros de Vercel: `[BOT_ERROR]`, `[BOT_ASK_ERROR]`, `[BOT_MODEL_ERROR]` (429 indica cupo agotado; 400 o 403, clave o solicitud no válida) o `[BOT_DAILY_LIMIT]` |

## Límites y privacidad

- Cada persona puede enviar 20 mensajes por hora. El total es de 500 en 24 horas (`lib/bot/respond.ts`).
- El número de teléfono no se guarda: se almacena un código derivado (HMAC) para limitar el uso y mantener el hilo.
- En el nivel gratuito, Google puede usar los mensajes y las respuestas para mejorar sus productos, con revisión humana.
  Por eso la primera respuesta de cada conversación incluye un aviso, y la política de privacidad lo declara. La
  consulta se envía con `store: false`, que evita el almacenamiento de la conversación, pero no ese uso.
- `/api/cron/cleanup-bot-messages` elimina a diario las consultas con más de 30 días. Requiere `CRON_SECRET`.
- Cambiar `WHATSAPP_APP_SECRET` reinicia los códigos: las conversaciones previas dejan de asociarse a su remitente.

## Pruebas

`npm run test:bot` cubre la firma, la lectura del webhook, los límites, las fallas, la conexión del número y la consulta al modelo, sin red.
