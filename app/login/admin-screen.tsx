import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import type { GoogleError } from "@/lib/auth/google";
import { GoogleButton } from "./google-button";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { PhotoMosaic, type MosaicPhoto } from "./photo-mosaic";
import { LOGIN_VARIANTS } from "./variants";
import styles from "./participant.module.css";
import admin from "./admin.module.css";

const PHOTOS: MosaicPhoto[] = [
  { src: "/fotos/DSC05686.webp", alt: "Una tuna toca en el escenario junto a las letras de la UNI", focus: 0.33, caption: "Detrás de cada final hay un equipo." },
  { src: "/fotos/DSC05379.webp", alt: "Tres participantes escuchan con atención en el auditorio", focus: 0.45, caption: "Cada postulación cuenta." },
  { src: "/fotos/DSC05444.webp", alt: "Dos participantes presentan su proyecto ante el público", focus: 0.6, caption: "Cada nota abre una puerta." },
];

type Props = { unauthorized: boolean; signedIn: boolean; googleEnabled: boolean; googleError: GoogleError | null };

/** Acceso de la directiva: formulario sobre la tinta de la marca y, al lado, las fotos del evento en mosaico. */
export function AdminScreen({ unauthorized, signedIn, googleEnabled, googleError }: Props) {
  const view = LOGIN_VARIANTS.admin;
  return (
    <main className={`${styles.page} relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-ink text-white`}>
      <LoginBackdrop />
      <div aria-hidden="true" className={`${admin.wash} pointer-events-none absolute inset-0`} />
      <div aria-hidden="true" className={`${styles.grid} pointer-events-none absolute inset-0`} />

      <div className={`${admin.column} relative z-10 flex flex-1 flex-col justify-center px-6 pb-10 pt-4 sm:px-8 lg:py-10 lg:min-h-dvh lg:w-[46%] lg:px-12`}>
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
            <h1 className={`${admin.title} mt-8 text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-[2.6rem]`}>
              Panel de directiva
            </h1>
            <p className="mt-3 text-pretty text-base leading-7 text-white/75">{view.description}</p>
          </div>

          <div className={`${admin.fields} mt-8`}>
            {unauthorized && (
              <p role="alert" className="mb-5 border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
                Tu cuenta no tiene permiso para acceder a esta sección.
              </p>
            )}
            <LoginForm
              identifierLabel={view.identifierLabel}
              identifierPlaceholder={view.identifierPlaceholder}
              transitionMessage={view.transitionMessage}
              buttonClass={view.buttonClass}
              inputFocusClass={view.inputFocusClass}
              passwordLabel="Clave de acceso"
              submitLabel="Ingresar al panel"
              submitArrow
              withIcons
            />
            {googleEnabled && (
              <div className="mt-4">
                <GoogleButton initialError={googleError} />
              </div>
            )}
            {signedIn && (
              <div className="mt-4">
                <LogoutButton variant="outline" className="min-h-10 w-full rounded-none border-white/20 bg-transparent text-white hover:bg-white/5" />
              </div>
            )}
          </div>

          <div className={`${admin.footer} mt-8 border-t border-white/10 pt-4`}>
            <p className="flex items-start gap-2 text-sm leading-6 text-white/65">
              <Lock aria-hidden="true" className="mt-1 size-4 shrink-0" />
              Acceso solo para miembros de la directiva 2027.
            </p>
            <Link href="/" className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm text-white/65 transition-colors hover:text-white">
              <ArrowLeft aria-hidden="true" className="size-4" />
              Volver al sitio
            </Link>
          </div>
        </div>
      </div>

      <div className="relative z-[1] order-first h-[36svh] min-h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:order-none lg:h-auto lg:w-[58%]">
        <PhotoMosaic photos={PHOTOS} label="Fotos de Hult Prize at UNI" />
      </div>
    </main>
  );
}
