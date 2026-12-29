# Jurado y puntaje final

Este documento describe el recorrido del jurado, la conducción de las etapas desde `/admin/jurados` y el cálculo del puntaje final. La referencia es el documento de bases 2027 (secciones 4 y 6).

## Etapas

La semifinal y la final se califican por separado con la misma rúbrica. Cada etapa (`evaluation_stages`) tiene un estado:

| Estado | Jurado | Directiva |
|---|---|---|
| `BLOQUEADA` | No ve a los equipos | Confirma equipos y reparte jurados |
| `ABIERTA` | Califica y corrige sus notas, incluso las enviadas | Sigue el avance y cierra la etapa |
| `CERRADA` | Consulta sus notas | Publica u oculta los resultados, o reabre |

Reglas de apertura (`openingBlocker` en `lib/jurado/stages.ts`):

- Una etapa requiere al menos una asignación.
- La final requiere la semifinal cerrada.
- La semifinal no se reabre cuando la final ya tiene calificaciones. Al reabrirla, la final vuelve a `BLOQUEADA` y las notas publicadas se ocultan.

## Flujo de la directiva

1. Crear las cuentas en `/admin/jurados`. La clave se genera o se indica, se muestra una sola vez y puede enviarse por correo.
2. Confirmar los equipos. La semifinal propone los 24 mejores promedios de entregables; la final, los 9 mejores puntajes de la semifinal.
3. Repartir los equipos. La selección de varios jurados a la vez equivale a un salón.
4. Abrir la etapa, seguir el avance y cerrarla.
5. Publicar las notas. Las de la semifinal se publican el día de la final.

Al confirmar a los finalistas, cada equipo ve en su portal si pasó a la final.

## Puntaje final

1. Cada jurado asigna una nota entera de 1 a 5 en Equipo, Idea, Impacto y Viabilidad.
2. El puntaje de un jurado es el promedio ponderado de sus criterios. Las bases no definen pesos, por lo que los cuatro valen lo mismo; el peso se puede editar en la rúbrica.
3. El puntaje del equipo es el promedio de los puntajes de sus jurados. Tener más o menos jurados no da ventaja.
4. Solo cuentan las evaluaciones enviadas; los borradores no.
5. Los equipos con el mismo puntaje comparten puesto. El sistema señala el empate en el último cupo y no lo resuelve: las bases lo dejan a la deliberación del jurado y, sin consenso, a la votación.

El sistema no compensa diferencias de criterio entre salones con jurados distintos.

## Acceso del jurado

El jurado ingresa en `/login/jurado` con su primer nombre y su clave personal. La comparación ignora mayúsculas y tildes. Cuando dos jurados comparten el primer nombre, la clave determina cuál de ellos ingresa. El correo también es válido.

## Privacidad

- Un jurado solo lee a sus equipos asignados y sus propias notas.
- El portal del equipo recibe promedios, nunca comentarios ni notas por jurado, y solo con la etapa cerrada y publicada.
- Las políticas RLS de `evaluations` y `evaluation_scores` exigen asignación y etapa abierta (`private.can_evaluate`).

## Pruebas

```bash
npm run test:jury
npm run test:queries   # requiere DATABASE_URL local
psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f tests/rls/policies.test.sql
```
