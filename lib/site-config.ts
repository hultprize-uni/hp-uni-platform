/**
 * Contenido pensado como editable/dinámico (futuro CMS - HU-7).
 * Los valores no confirmados por negocio se dejan como placeholders {{...}}.
 */

const closeDate = process.env.NEXT_PUBLIC_REGISTRATION_CLOSE_ISO?.trim() ?? ''
export const REGISTRATION_CLOSE_CONFIRMED = closeDate !== '' && !Number.isNaN(Date.parse(closeDate))
// Valor inicial; la fecha vigente se edita en el CMS (Portada).
export const REGISTRATION_CLOSE_ISO = REGISTRATION_CLOSE_CONFIRMED ? closeDate : null
const closeFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' })
// El servidor y el navegador separan la hora con espacios distintos; se unifican para que el texto coincida.
export const formatRegistrationClose = (iso: string) => closeFormat.format(new Date(iso)).replace(/\s/g, ' ')

export const NAV_LINKS = [
  { label: 'Inicio', href: '/#inicio' },
  { label: 'Sobre Hult Prize', href: '/#about' },
  { label: 'Cronograma', href: '/cronograma' },
  { label: 'Bootcamp', href: '/bootcamp' },
  { label: 'Sponsors', href: '/sponsors' },
  { label: 'Nuestro equipo', href: '/#equipo' },
  { label: 'FAQ', href: '/#faq' },
] as const

export const ROUTES = {
  registro: '/registro',
  matchmaking: '/#matchmaking',
}

// Etapas globales de Hult Prize (lenguaje propio UNICode)
export const GLOBAL_STAGES = [
  {
    key: 'qualifiers',
    tag: 'Etapa 01',
    title: 'Qualifiers',
    body: 'Compiten los campus de todo el mundo. Aquí tu equipo entra al torneo y valida su idea frente a la comunidad UNI.',
  },
  {
    key: 'nationals',
    tag: 'Etapa 02',
    title: 'Nationals',
    body: 'Los mejores equipos del país se enfrentan. La solución debe demostrar tracción, no solo un buen pitch.',
  },
  {
    key: 'incubadora',
    tag: 'Etapa 03',
    title: 'Incubadora Digital',
    body: 'Programa intensivo remoto para convertir el prototipo en un modelo operable y medible.',
  },
  {
    key: 'aceleradora',
    tag: 'Etapa 04',
    title: 'Aceleradora Global',
    body: 'Un verano de aceleración presencial con mentores de clase mundial y acceso a capital.',
  },
  {
    key: 'final',
    tag: 'Etapa 05',
    title: 'Final Global',
    body: 'La ronda final por el premio de impacto. El escenario donde la ingeniería peruana compite de igual a igual.',
  },
] as const

// Valores iniciales; los vigentes se editan en el CMS y se leen con getContactInfo().
export const CONTACT_CHANNELS = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '',
  linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL ?? '',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL ?? '',
} as const

export const FAQ_ITEMS = [
  {
    q: '¿Cuál es el reto de la edición 2027?',
    a: 'El reto invita a estudiantes a desarrollar emprendimientos sostenibles que respondan a desafíos sociales y ambientales. La convocatoria oficial de 2027 precisará el enfoque y sus criterios.',
  },
  {
    q: '¿Cuál es la fecha límite de inscripción?',
    a: REGISTRATION_CLOSE_ISO ? `El cierre de inscripciones es el ${formatRegistrationClose(REGISTRATION_CLOSE_ISO)} (hora de Perú).` : 'La fecha oficial de cierre se anunciará próximamente.',
  },
  {
    q: '¿Puedo postular si todavía no tengo equipo?',
    a: 'Sí. Puedes participar de forma individual y encontrar personas con intereses y habilidades complementarias en el grupo de WhatsApp que habilitará la organización. Consulta el apartado «Encuentra tu equipo» para conocer su disponibilidad.',
  },
  {
    q: '¿Quiénes pueden participar?',
    a: 'La convocatoria está dirigida a estudiantes que quieran desarrollar una propuesta de emprendimiento de impacto. Los requisitos oficiales se publicarán junto con las bases 2027.',
  },
  {
    q: '¿Necesito una idea terminada para inscribirme?',
    a: 'No necesitas tener una empresa constituida. Puedes empezar con una hipótesis de problema y trabajar la propuesta durante las etapas de la competencia.',
  },
] as const
