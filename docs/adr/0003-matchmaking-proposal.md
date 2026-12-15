# ADR 0003: Matchmaking de participantes individuales

* **Estado:** Aceptado; fases 1 a 3 implementadas
* **Fecha:** 2026-12-11
* **Autores:** Diego Pinedo

## Resumen

El sistema sugiere grupos entre las personas inscritas de forma individual. La directiva revisa cada sugerencia y la envía; cada participante acepta o rechaza desde un enlace en su correo. Quienes ya coordinaron un grupo por su cuenta siguen el mismo camino, sin pasar por el algoritmo.

Principios:

* El algoritmo sugiere, la directiva decide qué se envía y cada participante decide si se une.
* Ningún equipo se forma sin la conformidad de sus integrantes.
* Los datos de contacto se comparten solo cuando el equipo queda formado.

## Situación actual

| Hecho en el código | Consecuencia para el matchmaking |
|---|---|
| Una inscripción individual se guarda como un `Team` de un integrante, con el nombre "Postulación individual de ...". | Formar un grupo equivale a mover usuarios a un equipo nuevo. |
| El tipo de inscripción (`INDIVIDUAL` o `TEAM`) no se guarda. | No se distingue a quien busca equipo de quien compite solo por decisión propia. |
| El formulario solo pide nombre, correo, celular y código UNI. | No hay datos para decidir quién es compatible con quién. |
| Las cuentas no tienen contraseña hasta que la postulación se acepta. | Para responder una propuesta no se puede exigir inicio de sesión. |
| Los equipos inscritos exigen al menos un integrante de la UNI; la inscripción individual no lo exige, para admitir a personas externas. | Un grupo formado por individuales puede quedar sin integrante UNI, así que la regla se verifica al formar cada grupo (sección "Regla de integrante UNI"). |
| La política de privacidad indica que solo la organización y el jurado ven los datos. | Es necesario actualizarla antes de mostrar perfiles entre participantes. |

## Flujo

```mermaid
flowchart TD
    A[Inscripción individual con perfil] --> B[Bolsa de participantes sin equipo]
    B --> C[El sistema sugiere grupos]
    C --> D[La directiva revisa, ajusta y envía]
    B --> E[Grupo acordado por cuenta propia]
    E --> F[La directiva lo registra]
    D --> G[Correo a cada integrante]
    F --> G
    G --> H{Respuestas}
    H -->|Aceptan 2 o más| I[Equipo formado, estado PENDIENTE]
    H -->|Acepta menos de 2| B
    I --> J[Revisión habitual y envío de credenciales]
```

### Camino 1: grupo sugerido por el sistema

1. La pestaña "Sugerencias" de `/admin/matchmaking` muestra los grupos calculados con las inscripciones del momento.
2. Cada sugerencia muestra sus integrantes, un puntaje de compatibilidad y los motivos (perfiles cubiertos, horarios en común, temas compartidos).
3. La directiva puede quitar o intercambiar personas y luego enviar la propuesta.
4. Cada integrante recibe un correo con un enlace personal. La página muestra el nombre de pila, el perfil y los intereses de los demás, sin correo ni celular.
5. Cada integrante acepta o rechaza. El plazo es de 72 horas.

### Camino 2: grupo acordado por los participantes

1. Un integrante del grupo comunica a la organización quiénes lo forman, el nombre del equipo y quién lo lidera.
2. En la pestaña "Personas", la directiva selecciona de 2 a 4 personas y envía la propuesta.
3. Cada integrante recibe el mismo correo de confirmación. Esto evita que alguien quede en un equipo sin saberlo.

### Camino 3: la persona arma su equipo

1. En `/formar-equipo`, la persona escribe el correo con el que se inscribió y recibe un enlace válido por 24 horas. La respuesta de la página es la misma exista o no el correo, y no se envía más de un enlace cada 5 minutos.
2. Con el enlace, escribe el nombre del equipo y los correos de hasta 3 compañeros inscritos de forma individual.
3. Cada compañero recibe la invitación habitual. Quien arma el equipo queda como líder y no necesita confirmar de nuevo.

### Completar un equipo con lugar libre

La pestaña "Sugerencias" propone, para cada equipo de 2 o 3 personas, a quien mejor encaja entre quienes no entran en un grupo nuevo. Si nadie del equipo respondió las preguntas, se ofrece a quien más tiempo lleva esperando, sin puntaje. La persona se suma solo si ella y quien lidera el equipo aceptan. Si el equipo ya estaba admitido, quien se suma recibe sus credenciales automáticamente.

### Regla de integrante UNI

Todo equipo formado por matchmaking incluye al menos a una persona de la UNI (correo `@uni.pe` o `@uni.edu.pe`, o código de alumno válido). La regla se aplica en cada punto donde se arma un grupo:

| Punto | Comportamiento |
|---|---|
| Sugerencias del sistema | Cada grupo sugerido incluye a una persona UNI. Si hace falta, se intercambian personas entre grupos; el grupo que no se pueda corregir no se sugiere y sus integrantes permanecen en la bolsa. |
| Vista de la directiva | La lista marca a las personas UNI. Con una selección de tamaño válido y sin nadie UNI, el botón de envío queda deshabilitado y se explica el motivo. |
| Envío de la propuesta | El servidor rechaza el grupo sin persona UNI, aunque la petición no provenga de la vista. |
| Equipo armado por los participantes | Se rechaza la solicitud si ni quien invita ni las personas invitadas son de la UNI. |
| Resolución de una propuesta | Si quien era de la UNI rechaza o deja de estar disponible, y quienes aceptaron no incluyen a nadie UNI, la propuesta se cierra y todos vuelven a la bolsa. |

Sumar una persona a un equipo existente no requiere comprobación adicional: todo equipo existente ya cumple la regla.

### Resolución de una propuesta

| Resultado | Efecto |
|---|---|
| Todos aceptan | El equipo se forma de inmediato. |
| Al menos 2 aceptan y el resto rechaza o no responde | El equipo se forma con quienes aceptan. El correo lo advierte desde el inicio. |
| Ya no es posible llegar a 2, o vence el plazo sin lograrlo | La propuesta se cierra y todos vuelven a la bolsa. |

Quien rechaza no vuelve a ser sugerido con las mismas personas. El equipo formado queda en estado `PENDIENTE` y sigue la revisión que ya existe, incluido el envío de credenciales.

## Perfil de matchmaking

La inscripción individual agrega una casilla marcada por defecto ("Ayúdenme a encontrar equipo") y tres preguntas que se responden con un toque, sin escribir:

| Pregunta | Opciones |
|---|---|
| ¿Qué se te da mejor? | Negocios, Tecnología, Diseño, Comunicación o Investigación (una) |
| ¿Qué tema te mueve? | Educación, Salud, Medio ambiente, Alimentación, Empleo o Inclusión (hasta 3) |
| ¿Cuándo puedes reunirte? | Mañanas, Tardes, Noches o Fines de semana (varias) |

Al desmarcar la casilla no se hace ninguna pregunta. Las claves y etiquetas se definen en `lib/matchmaking/profile.ts`.

Las personas inscritas antes de este cambio aparecen sin respuestas: pueden agruparse a mano, pero no entran en las sugerencias automáticas.

## Algoritmo

### Quiénes participan

Personas con perfil completo que buscan equipo, son el único integrante de una postulación no rechazada, no tienen entregables ni evaluaciones y no están en otra propuesta abierta.

### Puntaje de compatibilidad (0 a 100)

| Criterio | Peso | Cálculo |
|---|---|---|
| Perfiles complementarios | 40 | Perfiles distintos dividido entre el número de integrantes |
| Horarios en común | 35 | 0 franjas comunes: grupo descartado; 1 franja: 20; 2 o más: 35 |
| Intereses compartidos | 25 | Proporción de parejas del grupo con al menos un tema en común |

Ejemplo: un grupo de 4 con dos perfiles de Tecnología, uno de Negocios y uno de Diseño (30), una franja común (20) y 4 de 6 parejas con un tema compartido (17) obtiene **67 de 100**.

### Armado de los grupos

1. Definir el número de grupos para que tengan como máximo 4 personas y tamaños parejos (con 9 personas: 3, 3 y 3; no 4, 4 y 1).
2. Iniciar cada grupo con la persona que más tiempo lleva esperando.
3. Agregar, una a una, a la persona que más sube el puntaje del grupo.
4. Corregir los grupos sin persona UNI mediante intercambios con grupos que tengan más de una; descartar los que no se puedan corregir.
5. Probar intercambios entre grupos y conservar los que mejoran el puntaje total, sin dejar a ningún grupo sin persona UNI.

Quien no encaja en ningún grupo por horario permanece en la bolsa para la siguiente ronda.

Se propone una regla de puntaje en lugar de un modelo de IA: el resultado se puede explicar a un participante, se prueba con `node --test`, no tiene costo por uso y no envía datos personales a terceros.

## Cambios técnicos

### Datos

```prisma
model MatchProfile {
  userId         String   @id @db.Uuid
  lookingForTeam Boolean  @default(true)
  skill          String?
  interests      String[] // Hasta 3 temas
  availability   String[]
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}

model MatchProposal {
  id           String              @id @default(uuid())
  teamName     String
  origin       MatchOrigin         // SUGERIDA | ACORDADA
  status       MatchProposalStatus @default(ENVIADA) // ENVIADA | CONFORMADA | CERRADA
  expiresAt    DateTime
  resultTeamId String?
  targetTeamId String?             // Equipo al que se propone sumar una persona
  invitations  MatchInvitation[]
  createdAt    DateTime            @default(now())
}

model MatchInvitation {
  id          String        @id @default(uuid())
  proposalId  String
  proposal    MatchProposal @relation(fields: [proposalId], references: [id], onDelete: Cascade)
  userId      String        @db.Uuid
  isLeader    Boolean       @default(false)
  tokenHash   String        @unique
  response    MatchResponse @default(PENDIENTE) // PENDIENTE | ACEPTADA | RECHAZADA
  respondedAt DateTime?
  sentAt      DateTime?     // Vacío si el correo no salió

  @@unique([proposalId, userId])
}
```

`MatchStartLink` guarda, por persona, el hash y el vencimiento del enlace de `/formar-equipo`.

Las tablas activan RLS sin políticas y revocan privilegios a `anon` y `authenticated`, igual que `site_visits`.

### Código

| Archivo | Contenido |
|---|---|
| `lib/matchmaking/engine.ts` | Funciones puras de puntaje y armado de grupos |
| `lib/matchmaking/proposal.ts` | Reglas puras de resolución de una propuesta |
| `lib/matchmaking/proposal-store.ts` | Transacciones: crear, responder, vencer, reenviar y cancelar |
| `lib/matchmaking/notify.ts` | Envío de los correos |
| `lib/actions/admin/matchmaking.ts` | Enviar, reenviar y cancelar propuestas |
| `lib/actions/matchmaking-response.ts` | Registrar la respuesta de un participante |
| `app/admin/matchmaking/page.tsx` | Sugerencias, personas e invitaciones |
| `app/propuesta/[token]/page.tsx` | Página pública para aceptar o rechazar |
| `lib/actions/matchmaking-self-service.ts` | Pedir el enlace y crear el equipo propio |
| `app/formar-equipo/` | Páginas para que una persona arme su equipo |
| `app/api/cron/resolve-proposals/route.ts` | Tarea diaria de propuestas vencidas |
| `lib/email/match-proposal-email.ts` | Correos de invitación, equipo formado y propuesta sin completar |
| `tests/admin-matchmaking-engine.test.mjs` | Pruebas del motor, la resolución y los correos |
| `tests/matchmaking-db.test.mjs` | Pruebas de las transacciones contra un PostgreSQL local |

### Formación del equipo

En una sola transacción: crear el `Team`, mover a los integrantes que aceptaron, dejar un único líder, eliminar las postulaciones individuales que quedan vacías y marcar la propuesta como `CONFORMADA`. Si alguna de esas postulaciones tiene entregables o evaluaciones, la operación se cancela, porque eliminarla los borraría en cascada.

### Seguridad y privacidad

* El enlace usa un token aleatorio; la base guarda solo su hash y el token vence con la propuesta.
* Abrir el enlace no registra nada: la respuesta requiere pulsar un botón. Así, los filtros de correo que visitan enlaces no aceptan por la persona.
* El formulario informa que las respuestas se muestran a posibles compañeros; la casilla "Ayúdenme a encontrar equipo" permite no participar.
* La política de privacidad describe qué ven los compañeros propuestos y cuándo se comparten los contactos.

### Plazos vencidos

La resolución de propuestas vencidas ocurre al abrir `/admin/matchmaking` y en una tarea diaria, junto a la que ya existe en `vercel.json`.

## Entrega por fases

| Fase | Alcance | Valor |
|---|---|---|
| 1 | Perfil en la inscripción, bolsa en el panel y registro manual de grupos acordados (sin correo de confirmación; la directiva verifica la conformidad) | Resuelve los grupos ya acordados y empieza a reunir datos |
| 2 | Motor de sugerencias, envío de propuestas y página de respuesta; el camino 2 pasa a usar la confirmación por correo | Matchmaking completo |
| 3 | Registro del grupo acordado por los propios participantes y sugerencias para completar equipos de 2 o 3 | Menos trabajo para la directiva |

Se recomienda publicar la fase 1 cuanto antes: cada inscripción sin perfil obliga a pedirlo después.

## Opciones evaluadas

1. **Solo el grupo de WhatsApp (situación actual).** No requiere desarrollo, pero la organización no sabe quién sigue sin equipo.
2. **Asignación automática sin confirmación.** Es rápida, pero produce equipos que se disuelven.
3. **Sugerencia, revisión de la directiva y confirmación del participante.** Opción propuesta.

## Consecuencias

* Positivas: la directiva ve quién sigue sin equipo, los grupos nacen con perfiles complementarios y se reutiliza el flujo actual de aceptación.
* Negativas: el formulario individual crece en tres preguntas, se envían más correos y con pocos inscritos las sugerencias tienen poco margen para ser buenas.

## Decisiones pendientes

| Decisión | Recomendación |
|---|---|
| Tamaño mínimo de un equipo formado por matchmaking | 2 personas |
| Qué hacer si solo una parte del grupo acepta | Formar el equipo con quienes aceptan |
| Plazo para responder | 72 horas |
| Quién lidera un grupo sugerido | Quien más tiempo lleva inscrito; la directiva puede cambiarlo antes de enviar |
