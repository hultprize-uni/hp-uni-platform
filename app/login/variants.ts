import { Rocket, Scale, ShieldCheck, type LucideIcon } from "lucide-react";

// Presentación de cada pantalla de acceso. La autorización no depende de la pantalla usada: tras ingresar, el
// servidor envía a cada cuenta al panel que corresponde a su rol.

export type LoginVariant = "participante" | "admin" | "jurado";

type Variant = {
  title: string;
  description: string;
  icon: LucideIcon;
  identifierLabel: string;
  identifierPlaceholder: string;
  transitionMessage: string;
  badgeClass: string;
  buttonClass: string;
  inputFocusClass: string;
  linkClass: string;
  /** Foto lateral en pantallas anchas. */
  photo?: { src: string; caption: string };
  google: boolean;
  otherAccess: { href: string; label: string }[];
};

const PARTICIPANT_LINK = { href: "/login", label: "Soy participante" };
const JURY_LINK = { href: "/login/jurado", label: "Soy jurado" };
const ADMIN_LINK = { href: "/login/admin", label: "Soy de la directiva" };

export const LOGIN_VARIANTS: Record<LoginVariant, Variant> = {
  participante: {
    title: "Portal del participante",
    description: "Ingresa con el correo con el que te inscribiste y la contraseña que te enviamos.",
    icon: Rocket,
    identifierLabel: "Correo electrónico",
    identifierPlaceholder: "nombre@correo.com",
    transitionMessage: "Entrando a tu portal...",
    badgeClass: "border-brand-cyan/30 bg-brand-cyan/15 text-brand-cyan",
    buttonClass: "bg-brand-cyan text-brand-ink hover:bg-brand-cyan/85",
    inputFocusClass: "focus-visible:border-brand-cyan",
    linkClass: "text-brand-cyan",
    photo: { src: "/fotos/DSC05426.webp", caption: "Tu idea. Tu equipo. Tu impacto." },
    google: false,
    otherAccess: [JURY_LINK, ADMIN_LINK],
  },
  admin: {
    title: "Panel administrativo",
    description: "Acceso exclusivo para la directiva. Ingresa con tu correo o tu código UNI.",
    icon: ShieldCheck,
    identifierLabel: "Correo o código UNI",
    identifierPlaceholder: "nombre@uni.pe o 20231234A",
    transitionMessage: "Entrando al panel...",
    badgeClass: "border-brand-pink/30 bg-brand-pink/15 text-brand-pink-3",
    buttonClass: "bg-brand-pink text-brand-ink hover:bg-brand-pink-2",
    inputFocusClass: "focus-visible:border-brand-pink",
    linkClass: "text-brand-pink-3",
    google: true,
    otherAccess: [PARTICIPANT_LINK, JURY_LINK],
  },
  jurado: {
    title: "Panel del jurado",
    description: "Acceso para el jurado calificador. Ingresa con tu correo o tu código UNI.",
    icon: Scale,
    identifierLabel: "Correo o código UNI",
    identifierPlaceholder: "nombre@correo.com",
    transitionMessage: "Entrando a las evaluaciones...",
    badgeClass: "border-brand-yellow/30 bg-brand-yellow/15 text-brand-yellow",
    buttonClass: "bg-brand-yellow text-brand-ink hover:bg-brand-yellow/85",
    inputFocusClass: "focus-visible:border-brand-yellow",
    linkClass: "text-brand-yellow",
    google: false,
    otherAccess: [PARTICIPANT_LINK, ADMIN_LINK],
  },
};
