import { z } from 'zod'
import { FAQ_ITEMS, GLOBAL_STAGES } from '../site-config.ts'
import { heroImageSchema } from './hero-images.ts'

export const GLOBAL_JOURNEY_SOURCE = 'https://www.hultprize.org/en/competition'
export const CAMPUS_HISTORY_SOURCE = 'https://portal.uni.edu.pe/index.php/rss/item/8629-universidad-nacional-de-ingenieria-celebro-gran-final-del-hult-prize-2026-con-innovadores-proyectos-estudiantiles'
export const PITCH_SCHEDULE_HREF = '/cronograma#hitos-programa'

export const EDITORIAL_CARDS = {
  scenes: { label: 'Tres escenas', photo: true },
  gallery: { label: 'Galería de ediciones', photo: true },
  aboutPhoto: { label: 'Foto de la presentación', photo: true },
  aboutSteps: { label: 'Pasos de la presentación', photo: false },
  requirements: { label: 'Tarjetas de requisitos', photo: true },
  matchmaking: { label: 'Búsqueda de equipo', photo: true },
  faq: { label: 'Preguntas frecuentes', photo: false },
  stages: { label: 'Etapas de la competencia global', photo: false },
  history: { label: 'Hitos históricos de la UNI', photo: false },
} as const

export const EDITORIAL_FIELDS = {
  global: {
    globalHeading: { label: 'Título del recorrido global', max: 120, initial: 'De la UNI al escenario global' },
    globalMission: { label: 'Misión de Hult Prize global', max: 1000, initial: 'Hult Prize impulsa a estudiantes de todo el mundo a crear empresas sostenibles que resuelvan desafíos sociales y ambientales. Durante la competencia, los equipos ponen a prueba sus ideas y desarrollan soluciones alineadas con los Objetivos de Desarrollo Sostenible.' },
  },
  campus: {
    campusHeading: { label: 'Título de Nosotros', max: 120, initial: 'Hult Prize at UNI' },
    campusIntro: { label: 'Presentación del capítulo UNI', max: 1000, initial: 'Somos la comunidad estudiantil que organiza la competencia de Hult Prize en la Universidad Nacional de Ingeniería. Reunimos a estudiantes de distintas carreras para desarrollar y presentar ideas de emprendimiento de impacto.' },
    mission: { label: 'Misión del capítulo UNI', max: 1000, initial: 'Acompañar a estudiantes de la UNI a convertir problemas de su entorno en proyectos de emprendimiento con impacto medible.' },
    vision: { label: 'Visión del capítulo UNI', max: 1000, initial: 'Consolidar una comunidad universitaria que impulse soluciones sostenibles desde el Perú y las conecte con oportunidades de alcance global.' },
    historyHeading: { label: 'Título de los hitos históricos', max: 120, initial: 'Hitos de nuestra comunidad' },
  },
  home: {
    scenesHeading: { label: 'Título de las tres escenas', max: 120, initial: 'De la idea al pitch' },
    galleryHeading: { label: 'Título de la galería', max: 120, initial: 'Así se vive Hult Prize.' },
    galleryIntro: { label: 'Descripción de la galería', max: 300, initial: 'Fotos de la UNI y de otras ediciones del concurso.' },
    requirementsHeading: { label: 'Título del bloque de requisitos', max: 120, initial: 'Lo que necesitas.' },
    requirementsIntro: { label: 'Descripción del bloque de requisitos', max: 300, initial: 'Revisa las bases oficiales antes de postular.' },
    requirementsPrompt: { label: 'Mensaje antes del botón de inscripción', max: 120, initial: '¿Listo para empezar?' },
    requirementsCta: { label: 'Botón de inscripción en Requisitos', max: 40, initial: 'Inscribir Equipo' },
    goalsHeading: { label: 'Título del bloque de ODS', max: 120, initial: '¿Qué problema te gustaría resolver?' },
    goalsIntro: { label: 'Descripción del bloque de ODS', max: 300, initial: 'Tu propuesta debe contribuir a los Objetivos de Desarrollo Sostenible.' },
    matchmakingCta: { label: 'Botón del bloque Búsqueda de equipo', max: 60, initial: 'Buscar equipo' },
    faqHeading: { label: 'Título de las preguntas frecuentes', max: 120, initial: 'Lo que todo postulante quiere saber.' },
  },
} as const

function textFields<T extends Record<string, { max: number; initial: string }>>(fields: T) {
  const schema = {} as Record<keyof T, z.ZodDefault<z.ZodString>>
  const defaults = {} as Record<keyof T, string>
  for (const key in fields) {
    schema[key] = z.string().trim().min(1).max(fields[key].max).default(fields[key].initial)
    defaults[key] = fields[key].initial
  }
  return { schema: z.object(schema), defaults }
}

const global = textFields(EDITORIAL_FIELDS.global)
const campus = textFields(EDITORIAL_FIELDS.campus)
const home = textFields(EDITORIAL_FIELDS.home)

export const editorialTextCardSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000),
})
export const editorialPhotoCardSchema = editorialTextCardSchema.extend({
  src: heroImageSchema.shape.src,
  alt: z.string().trim().min(1).max(180),
})

const cards = {
  scenes: [
    { title: 'Encuentra tu equipo', description: 'Conoce a otros estudiantes y reúne habilidades para tu proyecto.', src: '/fotos/DSC05426.webp', alt: 'Tres participantes juntos en el auditorio de Hult Prize at UNI' },
    { title: 'Desarrolla tu idea', description: 'Valida tu propuesta y ponla a prueba en el Bootcamp.', src: '/fotos/DSC05379.webp', alt: 'Estudiantes atentos a una presentación de Hult Prize at UNI' },
    { title: 'Presenta tu pitch', description: 'Conoce cuándo podrá tu equipo presentar su solución ante el jurado.', src: '/fotos/proyecto-4.webp', alt: 'Un estudiante presenta el proyecto de su equipo en Hult Prize at UNI' },
  ],
  gallery: [
    { src: '/fotos/proyecto-1.webp', alt: 'Un participante presenta una propuesta ante el público', title: 'Compartir', description: '' },
    { src: '/fotos/ediciones/utpl-2019-escenario.webp', alt: 'Estudiantes observan una presentación desde el auditorio de Hult Prize', title: 'Aprender', description: '' },
    { src: '/fotos/proyecto-3.webp', alt: 'Una participante presenta su propuesta frente al público', title: 'Proponer', description: '' },
    { src: '/fotos/ediciones/utpl-2017-proyecto.webp', alt: 'Un equipo universitario presenta su propuesta junto a una pantalla durante Hult Prize', title: 'Conectar', description: '' },
  ],
  aboutPhoto: [
    { src: '/fotos/ediciones/utpl-2017-pitch.webp', alt: 'Un participante presenta su proyecto junto a un banner de Hult Prize en la UTPL', title: 'Ideas en voz alta.', description: '' },
  ],
  aboutSteps: [
    { title: 'Elige un problema', description: 'Empieza por algo que te importe.' },
    { title: 'Suma otras miradas', description: 'Conecta ideas y habilidades distintas.' },
    { title: 'Prueba tu solución', description: 'Aprende, ajusta y vuelve a intentarlo.' },
  ],
  requirements: [
    { src: '/fotos/DSC05426.webp', alt: 'Participantes reunidos en la UNI', title: 'Equipos de 1 a 4 personas', description: 'Participa solo o con hasta tres personas más.' },
    { src: '/fotos/hero-4.webp', alt: 'Estudiantes en el auditorio de la UNI', title: 'Mínimo 1 estudiante UNI', description: 'Al menos una persona matriculada en la UNI.' },
  ],
  matchmaking: [
    { title: 'Encuentra a tu equipo.', description: 'Conoce estudiantes, combina habilidades y empieza a construir.', src: '/fotos/ediciones/utpl-2019-estudiantes.webp', alt: 'Cuatro estudiantes juntas durante Hult Prize en la UTPL' },
  ],
  faq: FAQ_ITEMS.map(item => ({ title: item.q, description: item.a })),
  stages: GLOBAL_STAGES.map((stage, index) => ({
    title: ['Fase campus', 'Fase nacional', 'Incubación digital', 'Aceleradora global', 'Final global'][index],
    description: stage.body,
  })),
  history: [
    { title: 'Final OnCampus 2026', description: 'Siete equipos finalistas presentaron soluciones en áreas como educación financiera, agroindustria y construcción digital.' },
    { title: 'Pase a la etapa nacional', description: 'BiMarket ganó la final de campus y obtuvo el pase para representar a la UNI en la competencia nacional de 2026.' },
  ],
}

export const landingEditorialSchema = z.object({
  global: global.schema,
  campus: campus.schema,
  home: home.schema,
  scenes: z.array(editorialPhotoCardSchema).length(cards.scenes.length),
  gallery: z.array(editorialPhotoCardSchema).length(cards.gallery.length),
  aboutPhoto: z.array(editorialPhotoCardSchema).length(cards.aboutPhoto.length),
  aboutSteps: z.array(editorialTextCardSchema).length(cards.aboutSteps.length).default(cards.aboutSteps),
  requirements: z.array(editorialPhotoCardSchema).length(cards.requirements.length),
  matchmaking: z.array(editorialPhotoCardSchema).length(cards.matchmaking.length).default(cards.matchmaking),
  faq: z.array(editorialTextCardSchema).length(cards.faq.length).default(cards.faq),
  stages: z.array(editorialTextCardSchema).length(cards.stages.length),
  history: z.array(editorialTextCardSchema).length(cards.history.length),
})

export type LandingEditorial = z.infer<typeof landingEditorialSchema>
export const DEFAULT_LANDING_EDITORIAL: LandingEditorial = {
  global: global.defaults, campus: campus.defaults, home: home.defaults, ...cards,
}
