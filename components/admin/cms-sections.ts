export const CMS_ADMIN_PATH = "/admin/cms";

export const CMS_SECTIONS = [
  {
    href: "/admin/inicio",
    label: "Fotos del inicio",
    description: "Edita las fotos del carrusel y el fondo de la portada.",
  },
  {
    href: "/admin/bootcamp",
    label: "Bootcamp",
    description: "Actualiza las fechas, los temas, los ponentes y el enlace de Luma.",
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
