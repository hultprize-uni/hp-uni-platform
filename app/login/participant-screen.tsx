import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { PhotoMosaic } from "./photo-mosaic";
import { LOGIN_VARIANTS } from "./variants";
import styles from "./participant.module.css";

const LINK = "inline-flex min-h-10 items-center text-sm text-white/65 transition-colors hover:text-white";

/** Acceso de participantes: formulario sobre el degradado y, al lado, las fotos del evento. */
export function ParticipantScreen({ unauthorized, signedIn }: { unauthorized: boolean; signedIn: boolean }) {
  const view = LOGIN_VARIANTS.participante;
  return (
    <main className={`${styles.page} relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-ink text-white`}>
      <LoginBackdrop />
      <div aria-hidden="true" className={`${styles.wash} pointer-events-none absolute inset-0`} />
      <div aria-hidden="true" className={`${styles.grid} pointer-events-none absolute inset-0`} />

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 sm:px-8 lg:right-auto lg:w-[40%] lg:px-12">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className={`${styles.logo} h-14 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.5)] lg:h-20`}
          />
        </Link>
        <Link href="/" className={`${LINK} gap-1.5 bg-black/60 px-3 text-white/90 backdrop-blur-sm lg:bg-transparent lg:text-white/65 lg:backdrop-blur-none`}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al sitio
        </Link>
      </header>

      <div className={`${styles.column} relative z-10 flex flex-1 flex-col justify-center px-6 pb-10 pt-2 sm:px-8 lg:min-h-dvh lg:w-[40%] lg:px-12 lg:pb-10 lg:pt-32`}>
        <div className={`${styles.form} mx-auto w-full max-w-sm`}>
          <div>
            <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight xl:text-5xl">Entra a tu portal</h1>
            <p className="mt-3 text-pretty text-base leading-7 text-white/75">{view.description}</p>
          </div>

          <div className={`${styles.fields} mt-8`}>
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
              withIcons
            />
            {signedIn && (
              <div className="mt-4">
                <LogoutButton variant="outline" className="min-h-10 w-full rounded-none border-white/20 bg-transparent text-white hover:bg-white/5" />
              </div>
            )}
          </div>

          <p className={`${styles.signup} mt-6 text-sm text-white/75`}>
            ¿Aún no te inscribes?{" "}
            <Link href="/registro" className={`font-semibold underline underline-offset-4 hover:text-white ${view.linkClass}`}>
              Inscribe a tu equipo
            </Link>
          </p>
        </div>
      </div>

      <div className="relative z-[1] order-first h-[38svh] min-h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:order-none lg:h-auto lg:w-[64%]">
        <PhotoMosaic />
      </div>
    </main>
  );
}
