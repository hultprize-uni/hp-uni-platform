import { CalendarDays, CircleHelp, Flag, Handshake, Image, Landmark, Presentation, Sparkles, UsersRound, type LucideIcon } from "lucide-react";

export const CMS_PATH = "/admin/cms";

export type CmsSection = {
  slug: string;
  label: string;
  description: string;
  /** Lugar público donde se ve el contenido. */
  live: string;
  icon: LucideIcon;
};

/** Contenido que cambia durante la edición: fechas, sesiones y entidades aliadas. */
export const SEASON_SECTIONS = {
  cronograma: {
    slug: "cronograma",
    label: "Cronograma",
    description: "Fechas e hitos del programa, en el orden en que aparecen en la web.",
    live: "/cronograma",
    icon: CalendarDays,
  },
  bootcamp: {
    slug: "bootcamp",
    label: "Bootcamp",
    description: "Sesiones, ponentes y enlace de inscripción en Luma.",
    live: "/bootcamp",
    icon: Presentation,
  },
  aliados: {
    slug: "aliados",
    label: "Alianzas",
    description: "Patrocinadores y comunidades que aparecen en la landing y en la página de sponsors.",
    live: "/#aliados",
    icon: Handshake,
  },
} as const satisfies Record<string, CmsSection>;

/** Secciones de la landing, en el orden en que se recorren. */
export const LANDING_SECTIONS = {
  portada: {
    slug: "portada",
    label: "Portada",
    description: "Inscripciones, mensaje principal, fotos del carrusel y vista previa en Google y redes.",
    live: "/#inicio",
    icon: Image,
  },
  presentacion: {
    slug: "presentacion",
    label: "Presentación",
    description: "Las tres escenas, qué es Hult Prize y las etapas de la competencia global.",
    live: "/#recorrido",
    icon: Sparkles,
  },
  nosotros: {
    slug: "nosotros",
    label: "Nosotros",
    description: "Misión, visión e hitos del capítulo UNI, galería y ganadores de la edición anterior.",
    live: "/#nosotros",
    icon: Landmark,
  },
  participar: {
    slug: "participar",
    label: "Participar",
    description: "Requisitos, Objetivos de Desarrollo Sostenible, búsqueda de equipo y grupo de WhatsApp.",
    live: "/#requisitos",
    icon: Flag,
  },
  equipo: {
    slug: "equipo",
    label: "Equipo y contacto",
    description: "Personas de la organización y correo de contacto.",
    live: "/#equipo",
    icon: UsersRound,
  },
  preguntas: {
    slug: "preguntas",
    label: "Preguntas y cierre",
    description: "Preguntas frecuentes, mensaje final y pie de página.",
    live: "/#faq",
    icon: CircleHelp,
  },
} as const satisfies Record<string, CmsSection>;

export const CMS_GROUPS: { title: string; sections: CmsSection[] }[] = [
  { title: "Edición en curso", sections: Object.values(SEASON_SECTIONS) },
  { title: "Página de inicio", sections: Object.values(LANDING_SECTIONS) },
];

export const cmsHref = (slug: string): string => `${CMS_PATH}/${slug}`;
