import { z } from 'zod'
import { httpsUrl } from '../public-content.ts'
import { CONTACT_CHANNELS, FAQ_ITEMS, GLOBAL_STAGES, REGISTRATION_CLOSE_ISO } from '../site-config.ts'
import { heroImageSchema } from './hero-images.ts'

const GLOBAL_JOURNEY_SOURCE = 'https://www.hultprize.org/en/competition'
const CAMPUS_HISTORY_SOURCE = 'https://portal.uni.edu.pe/index.php/rss/item/8629-universidad-nacional-de-ingenieria-celebro-gran-final-del-hult-prize-2026-con-innovadores-proyectos-estudiantiles'
export const PITCH_SCHEDULE_HREF = '/cronograma#hitos-programa'

/** Piezas repetidas y cuántas admite cada lista. Con `min` igual a `max`, la cantidad es fija. */
export const EDITORIAL_CARDS = {
  scenes: { photo: true, min: 3, max: 3 },
  gallery: { photo: true, min: 1, max: 12 },
  aboutPhoto: { photo: true, min: 1, max: 1 },
  aboutSteps: { photo: false, min: 1, max: 6 },
  requirements: { photo: true, min: 1, max: 6 },
  matchmaking: { photo: true, min: 1, max: 1 },
  bootcampMilestone: { photo: true, min: 1, max: 1 },
  faq: { photo: false, min: 1, max: 30 },
  stages: { photo: false, min: 1, max: 10 },
  history: { photo: false, min: 1, max: 12 },
} as const

type FieldKind = 'email' | 'url' | 'whatsapp' | 'datetime' | 'year'
export type EditorialField = { label: string; max: number; initial: string; optional?: boolean; kind?: FieldKind }

const LIMA_OFFSET_MS = 5 * 60 * 60 * 1000

/** Fecha y hora de Perú (UTC-5, sin horario de verano) en el formato de un campo datetime-local. */
export const toLimaInput = (iso: string) => new Date(Date.parse(iso) - LIMA_OFFSET_MS).toISOString().slice(0, 16)
/** Convierte el valor de un campo datetime-local, en hora de Perú, a ISO; null si está vacío. */
export const fromLimaInput = (value: string) => value ? new Date(value + ':00-05:00').toISOString() : null

const FIELD_KINDS: Record<FieldKind, { valid: (value: string) => boolean; message: string }> = {
  email: { valid: value => z.email().safeParse(value).success, message: 'Ingresa un correo válido.' },
  url: { valid: value => httpsUrl(value) !== null, message: 'Usa un enlace completo que empiece con https://' },
  whatsapp: { valid: value => httpsUrl(value, 'chat.whatsapp.com') !== null, message: 'Usa un enlace de grupo que empiece con https://chat.whatsapp.com/' },
  datetime: { valid: value => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + ':00-05:00')), message: 'Ingresa una fecha y hora válidas.' },
  year: { valid: value => /^20\d{2}$/.test(value), message: 'Ingresa un año, por ejemplo 2026.' },
}

// Un valor de entorno mal escrito no debe impedir que se guarde el resto del contenido.
const initialIf = (kind: FieldKind, value: string) => FIELD_KINDS[kind].valid(value) ? value : ''

export const EDITORIAL_FIELDS = {
  global: {
    globalHeading: { label: 'Título del recorrido global', max: 120, initial: 'De la UNI al escenario global' },
    globalMission: { label: 'Misión de Hult Prize global', max: 1000, initial: 'Hult Prize impulsa a estudiantes de todo el mundo a crear empresas sostenibles que resuelvan desafíos sociales y ambientales. Durante la competencia, los equipos ponen a prueba sus ideas y desarrollan soluciones alineadas con los Objetivos de Desarrollo Sostenible.' },
    globalLinkLabel: { label: 'Texto del enlace', max: 80, initial: 'Ver etapas en Hult Prize' },
    globalLinkUrl: { label: 'Destino del enlace', max: 500, initial: GLOBAL_JOURNEY_SOURCE, kind: 'url' },
  },
  campus: {
    campusHeading: { label: 'Título de Nosotros', max: 120, initial: 'Hult Prize at UNI' },
    campusIntro: { label: 'Presentación del capítulo UNI', max: 1000, initial: 'Somos la comunidad estudiantil que organiza la competencia de Hult Prize en la Universidad Nacional de Ingeniería. Reunimos a estudiantes de distintas carreras para desarrollar y presentar ideas de emprendimiento de impacto.' },
    mission: { label: 'Misión del capítulo UNI', max: 1000, initial: 'Acompañar a estudiantes de la UNI a convertir problemas de su entorno en proyectos de emprendimiento con impacto medible.' },
    vision: { label: 'Visión del capítulo UNI', max: 1000, initial: 'Consolidar una comunidad universitaria que impulse soluciones sostenibles desde el Perú y las conecte con oportunidades de alcance global.' },
    teamLinkLabel: { label: 'Enlace que lleva al equipo', max: 80, initial: 'Conoce al equipo organizador' },
    historyHeading: { label: 'Título de los hitos históricos', max: 120, initial: 'Hitos de nuestra comunidad' },
    historyLinkLabel: { label: 'Texto del enlace a la nota', max: 100, initial: 'Nota de la UNI sobre la edición 2026' },
    historyLinkUrl: { label: 'Destino del enlace a la nota', max: 500, initial: CAMPUS_HISTORY_SOURCE, kind: 'url' },
  },
  home: {
    scenesHeading: { label: 'Título de las tres escenas', max: 120, initial: 'De la idea al pitch' },
    galleryHeading: { label: 'Título de la galería', max: 120, initial: 'Así se vive Hult Prize.' },
    galleryIntro: { label: 'Descripción de la galería', max: 300, initial: 'Fotos de la UNI y de otras ediciones del concurso.' },
    winnersEdition: { label: 'Edición que se muestra', max: 4, initial: '2026', kind: 'year' },
    winnersHeading: { label: 'Título de los ganadores', max: 120, initial: 'Ganadores de la edición anterior.' },
    winnersIntro: { label: 'Descripción de los ganadores', max: 300, initial: 'Los equipos que llegaron al podio en la final OnCampus de la UNI.' },
    journeyHeading: { label: 'Título en la landing', max: 120, initial: 'Tu camino a la final.' },
    journeyScheduleCta: { label: 'Botón que lleva al cronograma', max: 60, initial: 'Ver cronograma completo' },
    journeyBootcampCta: { label: 'Botón que lleva al Bootcamp', max: 60, initial: 'Ver Bootcamp' },
    requirementsHeading: { label: 'Título del bloque de requisitos', max: 120, initial: 'Lo que necesitas.' },
    requirementsIntro: { label: 'Descripción del bloque de requisitos', max: 300, initial: 'Revisa las bases oficiales antes de postular.' },
    requirementsPrompt: { label: 'Mensaje antes del botón de inscripción', max: 120, initial: '¿Listo para empezar?' },
    requirementsCta: { label: 'Botón de inscripción en Requisitos', max: 40, initial: 'Inscribir Equipo' },
    goalsHeading: { label: 'Título del bloque de ODS', max: 120, initial: '¿Qué problema te gustaría resolver?' },
    goalsIntro: { label: 'Descripción del bloque de ODS', max: 300, initial: 'Tu propuesta debe contribuir a los Objetivos de Desarrollo Sostenible.' },
    goalsExampleTeam: { label: 'Equipo ganador que se cita como ejemplo', max: 120, initial: 'NeoPrint', optional: true },
    matchmakingCta: { label: 'Botón del bloque Búsqueda de equipo', max: 60, initial: 'Buscar equipo' },
    communityHeading: { label: 'Título de la ventana del grupo', max: 120, initial: 'Conecta con la comunidad.' },
    communityText: { label: 'Mensaje de la ventana del grupo', max: 600, initial: 'El grupo de WhatsApp es un espacio para conocer participantes y formar equipo. Al abrirlo, continuarás en una plataforma externa.' },
    communityCta: { label: 'Botón que abre el grupo', max: 60, initial: 'Abrir grupo de WhatsApp' },
    teamHeading: { label: 'Título del equipo', max: 120, initial: 'Conoce a nuestro equipo.' },
    teamIntro: { label: 'Bajada del equipo', max: 200, initial: 'Las personas detrás de cada idea.' },
    contactHeading: { label: 'Título de contacto', max: 120, initial: '¿Tienes dudas? Estamos para acompañarte.' },
    contactIntro: { label: 'Mensaje de contacto', max: 400, initial: 'Podrás contactar al equipo a través de sus perfiles de LinkedIn.' },
    partnersHeading: { label: 'Título en la landing', max: 120, initial: 'Alianzas estratégicas' },
    partnersIntro: { label: 'Descripción', max: 300, initial: 'Organizaciones que acompañan a los equipos con mentorías, espacios y recursos.' },
    partnersCta: { label: 'Botón que lleva a Sponsors', max: 80, initial: 'Conocer a los sponsors y sumarse' },
    faqHeading: { label: 'Título de las preguntas frecuentes', max: 120, initial: 'Lo que todo postulante quiere saber.' },
  },
  // Datos que se repiten fuera de la landing: correos, inscripción, privacidad y pie de todas las páginas.
  site: {
    contactEmail: { label: 'Correo de contacto', max: 200, initial: initialIf('email', CONTACT_CHANNELS.email), optional: true, kind: 'email' },
    whatsappUrl: { label: 'Enlace del grupo de WhatsApp', max: 300, initial: initialIf('whatsapp', process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL ?? ''), optional: true, kind: 'whatsapp' },
    registrationClose: { label: 'Cierre de inscripciones (hora de Perú)', max: 16, initial: REGISTRATION_CLOSE_ISO ? toLimaInput(REGISTRATION_CLOSE_ISO) : '', optional: true, kind: 'datetime' },
    tagline: { label: 'Lema al pie de la portada', max: 60, initial: 'Ideas que conectan' },
    footerText: { label: 'Descripción del pie de página', max: 300, initial: 'Competencia universitaria de emprendimiento de impacto. Iniciativa estudiantil de la Universidad Nacional de Ingeniería.' },
    seoTitle: { label: 'Título', max: 70, initial: 'Hult Prize at UNI 2027 — Emprendimiento de impacto' },
    seoDescription: { label: 'Descripción', max: 200, initial: 'Transforma tus ideas en startups de impacto global desde la Universidad Nacional de Ingeniería. Participa en Hult Prize at UNI 2027.' },
  },
} as const satisfies Record<string, Record<string, EditorialField>>

function textFields<T extends Record<string, EditorialField>>(fields: T) {
  const schema = {} as Record<keyof T, z.ZodType<string, string | undefined>>
  const defaults = {} as Record<keyof T, string>
  for (const key in fields) {
    const { max, initial, optional, kind }: EditorialField = fields[key]
    schema[key] = z.string().trim()
      .min(optional ? 0 : 1, 'Completa este campo.')
      .max(max, `Este campo admite hasta ${max} caracteres.`)
      .refine(value => !kind || !value || FIELD_KINDS[kind].valid(value), kind && FIELD_KINDS[kind].message)
      .default(initial)
    defaults[key] = initial
  }
  return { schema: z.object(schema), defaults }
}

const global = textFields(EDITORIAL_FIELDS.global)
const campus = textFields(EDITORIAL_FIELDS.campus)
const home = textFields(EDITORIAL_FIELDS.home)
const site = textFields(EDITORIAL_FIELDS.site)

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
  bootcampMilestone: [
    { title: 'Bootcamp de emprendimiento', description: 'Sesiones para desarrollar tu propuesta y preparar el pitch.', src: '/fotos/proyecto-2.webp', alt: 'Presentación de un proyecto en Hult Prize at UNI' },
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

const photoCards = (group: keyof typeof EDITORIAL_CARDS) =>
  z.array(editorialPhotoCardSchema).min(EDITORIAL_CARDS[group].min).max(EDITORIAL_CARDS[group].max)
const textCards = (group: keyof typeof EDITORIAL_CARDS) =>
  z.array(editorialTextCardSchema).min(EDITORIAL_CARDS[group].min).max(EDITORIAL_CARDS[group].max)

// Los grupos añadidos después de publicar llevan valor predeterminado: el contenido guardado sin ellos sigue siendo válido.
export const landingEditorialSchema = z.object({
  global: global.schema,
  campus: campus.schema,
  home: home.schema,
  site: site.schema.default(site.defaults),
  scenes: photoCards('scenes'),
  gallery: photoCards('gallery'),
  aboutPhoto: photoCards('aboutPhoto'),
  aboutSteps: textCards('aboutSteps').default(cards.aboutSteps),
  requirements: photoCards('requirements'),
  matchmaking: photoCards('matchmaking').default(cards.matchmaking),
  bootcampMilestone: photoCards('bootcampMilestone').default(cards.bootcampMilestone),
  faq: textCards('faq').default(cards.faq),
  stages: textCards('stages'),
  history: textCards('history'),
})

export type LandingEditorial = z.infer<typeof landingEditorialSchema>
export const DEFAULT_LANDING_EDITORIAL: LandingEditorial = {
  global: global.defaults, campus: campus.defaults, home: home.defaults, site: site.defaults, ...cards,
}
