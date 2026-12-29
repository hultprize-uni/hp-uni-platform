// Presentación de cada pantalla de acceso. La autorización no depende de la pantalla usada: tras ingresar, el
// servidor envía a cada cuenta al panel que corresponde a su rol.

export type LoginVariant = "participante" | "admin" | "jurado";

type Variant = {
  description: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  transitionMessage: string;
  buttonClass: string;
  inputFocusClass: string;
  linkClass: string;
  google: boolean;
};

const PINK = {
  buttonClass: "bg-brand-pink text-brand-ink hover:bg-brand-pink-2",
  inputFocusClass: "focus-visible:border-brand-pink",
  linkClass: "text-brand-pink-3",
};

export const LOGIN_VARIANTS: Record<LoginVariant, Variant> = {
  participante: {
    ...PINK,
    description: "Ingresa con el correo con el que te inscribiste y la contraseña que te enviamos.",
    identifierLabel: "Correo electrónico",
    identifierPlaceholder: "nombre@correo.com",
    transitionMessage: "Entrando a tu portal...",
    google: false,
  },
  admin: {
    ...PINK,
    description: "Ingresa con tu código de alumno y la clave que te entregó la directiva.",
    identifierLabel: "Código de alumno o correo",
    identifierPlaceholder: "20231234A",
    transitionMessage: "Entrando al panel...",
    google: true,
  },
  jurado: {
    ...PINK,
    description:
      "Gracias por evaluar a los equipos de Hult Prize at UNI 2027. Ingresa con tu nombre y la clave que recibiste por correo.",
    identifierLabel: "Nombre",
    identifierPlaceholder: "ROSARIO",
    transitionMessage: "Entrando a las evaluaciones...",
    google: false,
  },
};
