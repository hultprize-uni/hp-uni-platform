type ProgramItem = {
  date: string
  title: string
  label: string
  description?: string
}

export const BOOTCAMP_SESSIONS = [
  {
    date: '2027-01-05',
    title: 'Ecosistema emprendedor 101',
    label: 'Webinar 1',
    description: 'Conoce el ecosistema emprendedor peruano, sus incubadoras, aceleradoras y fondos. Revisaremos las bases del concurso.',
  },
  {
    date: '2027-01-06',
    title: 'Problematización',
    label: 'Webinar 2',
    description: 'Identifica un problema real y usa datos para demostrar a quién afecta y por qué vale la pena resolverlo.',
  },
  {
    date: '2027-01-08',
    title: 'Design Thinking y metodologías ágiles',
    label: 'Webinar 3',
    description: 'Aplica las cinco etapas de Design Thinking y descubre cómo Scrum y Lean Startup ayudan a trabajar en equipo.',
  },
  {
    date: '2027-01-12',
    title: 'Validación, viabilidad y escalamiento',
    label: 'Webinar 4',
    description: 'Valida tu idea, define un producto mínimo viable y evalúa si tu solución puede crecer.',
  },
  {
    date: '2027-01-13',
    title: 'El lado B del emprendimiento',
    label: 'Webinar 5',
    description: 'Conoce las dificultades y los riesgos de emprender antes de tomar decisiones para tu proyecto.',
  },
  {
    date: '2027-01-15',
    title: 'Skills, agentes de IA y Harness Engineering',
    label: 'Webinar 6',
    description: 'Explora el uso de agentes y herramientas como Claude Code, Antigravity, Codex y Kiro para desarrollar tu proyecto.',
  },
  {
    date: '2027-01-20',
    title: 'Pitch deck',
    label: 'Webinar 7',
    description: 'Presenta tu producto y explica su impacto con un pitch de cinco minutos.',
  },
  {
    date: '2027-01-22',
    title: 'Taller de pitch',
    label: 'Webinar 8',
    description: 'Pon en práctica lo aprendido en el webinar de pitch deck y ensaya tu presentación.',
  },
] satisfies ProgramItem[]

export const FINAL_STAGES = [
  { date: '2027-01-28', title: 'Semifinal', label: 'Fase final' },
  { date: '2027-02-06', title: 'Final', label: 'Fase final' },
] satisfies ProgramItem[]

const shortDate = new Intl.DateTimeFormat('es-PE', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export function formatProgramDate(iso: string) {
  return shortDate.format(new Date(iso))
}

export const BOOTCAMP_START = BOOTCAMP_SESSIONS[0].date
export const BOOTCAMP_END = BOOTCAMP_SESSIONS[BOOTCAMP_SESSIONS.length - 1].date
export const BOOTCAMP_DATES = new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'long',
  timeZone: 'UTC',
}).formatRange(new Date(BOOTCAMP_START), new Date(BOOTCAMP_END))
