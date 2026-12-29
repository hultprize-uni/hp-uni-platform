import { z } from "zod";

// Información con la que responde el bot de WhatsApp. Es texto libre: la directiva lo edita en /admin/bot y el
// modelo lo lee completo en cada consulta, por lo que no requiere un formato ni un entrenamiento previo.
// El cronograma y el bootcamp no se escriben aquí; se leen del CMS (ver lib/bot/context.ts).

export const MAX_KNOWLEDGE_LENGTH = 40_000;

export const botKnowledgeSchema = z.object({
  enabled: z.boolean(),
  text: z.string().trim().min(1).max(MAX_KNOWLEDGE_LENGTH),
});
export type BotKnowledge = z.infer<typeof botKnowledgeSchema>;

// Punto de partida tomado de las bases 2027. Los datos con versiones contradictorias entre las bases, la hoja de
// planificación y la web figuran como pendientes. El bot permanece en pausa hasta que la directiva guarde el texto.
export const DEFAULT_BOT_KNOWLEDGE: BotKnowledge = {
  enabled: false,
  text: `QUÉ ES HULT PRIZE AT UNI
Es la etapa universitaria (OnCampus) del Hult Prize en la Universidad Nacional de Ingeniería. Hult Prize es una competencia global en la que estudiantes crean startups sociales alineadas con los Objetivos de Desarrollo Sostenible (ODS) de las Naciones Unidas.

RETO 2027
El tema es libre: cada equipo elige el problema que quiere resolver, siempre que la solución esté alineada con al menos uno de los ODS.

QUIÉNES PUEDEN PARTICIPAR
- Estudiantes de pregrado o posgrado matriculados en una universidad, con al menos 18 años cumplidos al 15 de febrero de 2027.
- El equipo puede reunir estudiantes de distintas facultades o universidades, pero representa a una sola universidad y al menos un integrante debe estar inscrito en ella.
- Cada persona participa en un solo equipo.
- Los equipos que compiten tienen como máximo 4 integrantes.
- Quien no tiene equipo puede inscribirse de forma individual y pedir ayuda para formar uno.
- No hay tarifa de inscripción. Los gastos de transporte, comidas y alojamiento corren por cuenta de cada participante.

BOOTCAMP
Las sesiones son virtuales. Es obligatorio que al menos un integrante de cada equipo asista a las sesiones y talleres para poder llegar a las etapas finales.

ENTREGABLES
Son 3 y son obligatorios. Quien no entregue puede quedar descalificado; si hubo un motivo, se puede apelar con una justificación formal y evidencias.
1. Problematización: documento PDF con nombre del proyecto, descripción, problema y contexto, usuario y oportunidad. Abre el 6 de enero y se entrega el 12 de enero.
2. Lean Startup y validación: entrevistas para validar la idea, con evidencias (capturas de las sesiones virtuales, o fotos y balotario de las presenciales). Muestra según el modelo de negocio: B2B, 4 empresas; B2C, 30 usuarios; B2G, 2 instituciones. Abre el 8 de enero y el 100 % se entrega el 22 de enero.
3. Pitch deck: presentación en Canva o PPTX. Abre el 20 de enero.

SEMIFINAL
Jueves 28 de enero de 2027, presencial. 24 equipos presentan un pitch de 4 minutos en salones separados. Pasan 9 equipos a la final.

FINAL
Sábado 6 de febrero de 2027, presencial. Cada equipo tiene 5 minutos de pitch y 5 minutos de preguntas del jurado.

CRITERIOS DE EVALUACIÓN
El jurado califica del 1 al 5 en cuatro categorías: equipo, idea, impacto y viabilidad empresarial.

PREMIOS Y CERTIFICADOS
- El primer lugar obtiene S/ 1000, certificado de excelencia y el pase directo a la Competencia Nacional de Hult Prize.
- Reciben certificado de participación los equipos que completen su pitch y tengan al menos un integrante que haya asistido a las mentorías y talleres.

DESPUÉS DE LA ETAPA UNI
Competencia Nacional en mayo, con pitch en inglés; Incubadora Digital en junio y julio; Aceleradora Global en agosto, en el Reino Unido; y Final Global en septiembre, en Londres, con un premio de 1 millón de dólares.

CAUSAS DE DESCALIFICACIÓN
No cumplir los requisitos, participar en más de un equipo, incumplir plazos o entregas obligatorias, plagio o uso de material sin autorización, faltar a eventos obligatorios, dar información falsa o incumplir el Código de Conducta.

DATOS AÚN POR CONFIRMAR
- Fecha de cierre de inscripciones.
- Fecha y hora de entrega del pitch deck.
- Fecha de la entrega parcial del entregable 2.
- Mínimo de integrantes con el que un equipo puede competir.
- Lugar de la semifinal y de la final.`,
};
