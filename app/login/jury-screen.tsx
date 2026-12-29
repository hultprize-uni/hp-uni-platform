import Image from "next/image";
import Link from "next/link";
import { Gavel } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { BackLink } from "@/components/ui/back-link";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { PhotoMosaic, type MosaicPhoto } from "./photo-mosaic";
import { LOGIN_VARIANTS } from "./variants";
import styles from "./participant.module.css";
import admin from "./admin.module.css";
import jury from "./jury.module.css";

const PHOTOS: MosaicPhoto[] = [
  { src: "/fotos/DSC05444.webp", alt: "Dos participantes presentan su proyecto ante el público", focus: 0.6, caption: "Tu criterio elige la próxima gran idea." },
  { src: "/fotos/proyecto-3.webp", alt: "Una participante presenta su propuesta ante el público", focus: 0.53, caption: "Cuatro minutos para convencerte." },
  { src: "/fotos/ganador-1.webp", alt: "Un equipo ganador posa con sus diplomas en el escenario", focus: 0.45, caption: "Un solo equipo irá a la Nacional." },
];

/** Acceso del jurado (JUR-01): fotos del evento a la izquierda y formulario a la derecha. */
export function JuryScreen({ unauthorized, signedIn }: { unauthorized: boolean; signedIn: boolean }) {
  const view = LOGIN_VARIANTS.jurado;
  return (
    <main className={`${styles.page} relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-ink text-white`}>
      <LoginBackdrop />
      <div aria-hidden="true" className={`${jury.wash} pointer-events-none absolute inset-0`} />
      <div aria-hidden="true" className={`${styles.grid} ${jury.grid} pointer-events-none absolute inset-0`} />

      <div className="relative z-[1] h-[32svh] min-h-56 lg:absolute lg:inset-y-0 lg:left-0 lg:h-auto lg:w-[58%]">
        <PhotoMosaic photos={PHOTOS} label="Fotos de Hult Prize at UNI" mirrored />
      </div>

      <div className={`${admin.column} relative z-10 flex flex-1 flex-col justify-center px-6 pb-10 pt-4 sm:px-8 lg:ml-auto lg:min-h-dvh lg:w-[46%] lg:px-12 lg:py-10`}>
        <div className={`${styles.form} mx-auto w-full max-w-sm`}>
          <div>
            <Link href="/" aria-label="Hult Prize at UNI, ir al inicio" className="inline-block">
              <Image
                src="/logos/ef-hult-uni-degradado.png"
                alt="Hult Prize at UNI 2027"
                width={381}
                height={258}
                priority
                className={`${admin.logo} h-16 w-auto object-contain object-left lg:h-20`}
              />
            </Link>
            <h1 className={`${admin.title} mt-8 flex items-center gap-3 text-balance text-[2rem] font-bold leading-[1.05] tracking-tight sm:text-4xl`}>
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center border border-brand-pink/30 bg-brand-pink/15 text-brand-pink-3">
                <Gavel className="size-6" />
              </span>
              Bienvenido, jurado
            </h1>
            <p className="mt-4 text-pretty text-base leading-7 text-white/75">{view.description}</p>
          </div>

          <div className={`${admin.fields} mt-8`}>
            {unauthorized && (
              <p role="alert" className="mb-5 border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
                Tu cuenta no tiene permiso para acceder a esta sección.
              </p>
            )}
            <LoginForm
              jury
              withIcons
              submitArrow
              identifierLabel={view.identifierLabel}
              identifierPlaceholder={view.identifierPlaceholder}
              identifierHelp="Tu primer nombre, como figura en tu invitación."
              passwordLabel="Clave de jurado"
              transitionMessage={view.transitionMessage}
              buttonClass={view.buttonClass}
              inputFocusClass={view.inputFocusClass}
            />
            {signedIn && (
              <div className="mt-4">
                <LogoutButton variant="outline" className="min-h-10 w-full rounded-none border-white/20 bg-transparent text-white hover:bg-white/5" />
              </div>
            )}
          </div>

          <div className={`${admin.footer} mt-8 border-t border-white/10 pt-4`}>
            <BackLink>Volver al sitio</BackLink>
          </div>
        </div>
      </div>
    </main>
  );
}
