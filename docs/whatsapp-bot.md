# Bot de WhatsApp

El bot responde consultas sobre el concurso en un chat individual de WhatsApp. Usa la API oficial de Meta (Cloud API)
y el modelo Claude Haiku 5.5. No consulta inscripciones, equipos, entregas ni puntajes.

## Funcionamiento

1. Meta envía cada mensaje a `POST /api/whatsapp`. La ruta valida la firma, registra el mensaje y responde 200.
2. Después de responder, el servidor reúne la información y consulta al modelo.
3. La respuesta se envía a la persona y se guarda junto a la consulta.

| Archivo | Responsabilidad |
|---|---|
| `lib/bot/whatsapp.ts` | Firma, lectura del webhook y envío de mensajes |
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
  CMS y de las variables públicas, por lo que no se repiten en el texto.

Se recomienda listar los datos sin definir en la sección "DATOS AÚN POR CONFIRMAR": el bot indica que están pendientes en
lugar de suponerlos. La página también muestra las consultas que no pudo responder y permite probar el texto sin guardarlo.

## Puesta en marcha

1. Aplicar la migración `20261227120000_bot_messages` según `docs/setup.md`, antes de publicar el código.
2. Crear una app de tipo empresa en Meta for Developers y agregar el producto WhatsApp. Meta asigna un número de prueba.
3. Definir en Vercel las variables siguientes y volver a desplegar.

| Variable | Origen |
|---|---|
| `WHATSAPP_ACCESS_TOKEN` | Token de un usuario del sistema con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`. El token temporal del panel vence pronto. |
| `WHATSAPP_PHONE_NUMBER_ID` | Identificador del número en el panel de WhatsApp; no es el número de teléfono |
| `WHATSAPP_APP_SECRET` | Configuración de la app, sección básica |
| `WHATSAPP_VERIFY_TOKEN` | Texto aleatorio propio |
| `ANTHROPIC_API_KEY` | Clave de Claude Console |

4. En la configuración del webhook de Meta, indicar `https://www.hultprizeuni.org/api/whatsapp`, el mismo
   `WHATSAPP_VERIFY_TOKEN`, y suscribir el campo `messages`.
5. Revisar el texto en `/admin/bot`, probar algunas consultas, marcar "Bot activo" y guardar.

Para cambiar del número de prueba al definitivo basta con reemplazar `WHATSAPP_PHONE_NUMBER_ID` y, si corresponde, el token.

## Número definitivo

- Debe poder recibir un SMS o una llamada para la verificación.
- No puede estar registrado en WhatsApp ni en WhatsApp Business. Si lo está, primero se elimina esa cuenta.
- Una vez registrado en la API, no puede usarse a la vez en la aplicación de WhatsApp.

## Límites y privacidad

- Cada persona puede enviar 20 mensajes por hora. El total es de 500 en 24 horas (`lib/bot/respond.ts`).
- El número de teléfono no se guarda: se almacena un código derivado (HMAC) para limitar el uso y mantener el hilo.
- `/api/cron/cleanup-bot-messages` elimina a diario las consultas con más de 30 días. Requiere `CRON_SECRET`.
- Cambiar `WHATSAPP_APP_SECRET` reinicia los códigos: las conversaciones previas dejan de asociarse a su remitente.

## Pruebas

`npm run test:bot` cubre la firma, la lectura del webhook, los límites, las fallas y la consulta al modelo, sin red.
