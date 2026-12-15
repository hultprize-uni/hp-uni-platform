export const CMS_ADMIN_PATH = "/admin/cms";

export const CMS_SECTIONS = [
  {
    href: "/admin/textos-inicio",
    label: "Textos y botones del inicio",
    description: "Cambia el mensaje de portada, la presentación y los llamados a inscribirse.",
  },
  {
    href: "/admin/inicio",
    label: "Contenido y fotos de la landing",
    description: "Edita el carrusel, las escenas, la galería, el recorrido global y el contenido de Nosotros.",
  },
  {
    href: "/admin/cronograma",
    label: "Hitos del cronograma",
    description: "Crea, edita, elimina y reordena las fechas del programa.",
  },
  {
    href: "/admin/bootcamp",
    label: "Bootcamp",
    description: "Gestiona las sesiones, los ponentes y el enlace de Luma.",
  },
  {
    href: "/admin/aliados",
    label: "Aliados",
    description: "Gestiona patrocinadores y comunidades, sus logos y el orden en que aparecen.",
  },
  {
    href: "/admin/ganadores",
    label: "Ganadores",
    description: "Edita los nombres, las descripciones, las fotos y los enlaces de los equipos ganadores.",
  },
] as const;
