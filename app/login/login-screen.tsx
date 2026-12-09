import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { LogoutButton } from "@/components/auth/logout-button";
import type { GoogleError } from "@/lib/auth/google";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { GoogleButton } from "./google-button";
import { ParticipantScreen } from "./participant-screen";
import { LOGIN_VARIANTS, type LoginVariant } from "./variants";
import styles from "./login.module.css";

type Props = {
  variant: LoginVariant;
  unauthorized: boolean;
  signedIn: boolean;
  googleEnabled: boolean;
  googleError: GoogleError | null;
};

/** Pantalla de acceso: presentacional, sin acceso a la sesión. */
export function LoginScreen({ variant, unauthorized, signedIn, googleEnabled, googleError }: Props) {
  if (variant === "participante") return <ParticipantScreen unauthorized={unauthorized} signedIn={signedIn} />;
  const view = LOGIN_VARIANTS[variant];
  const Icon = view.icon;
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-ink text-white">
      <LoginBackdrop />
      <header className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className="h-16 w-auto object-contain sm:h-20"
          />
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 px-2 text-sm text-white/65 transition-colors hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al sitio
        </Link>
      </header>

      <div className="relative flex flex-1 items-center justify-center px-5 pb-12 pt-2 sm:px-8">
        <div className={`${styles.card} w-full max-w-md border border-white/15 bg-[#201d2e]/95 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]`}>
          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <span aria-hidden="true" className={`flex size-14 items-center justify-center border ${view.badgeClass}`}>
                <Icon className="size-7" />
              </span>
              <h1 className="mt-5 text-balance text-3xl font-bold tracking-tight">{view.title}</h1>
              <p className="mt-2 text-pretty text-sm leading-6 text-white/65">{view.description}</p>
            </div>
            {unauthorized && (
              <p role="alert" className="mt-5 border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
                Tu cuenta no tiene permiso para acceder a esta sección.
              </p>
            )}
            <div className="mt-6">
              <LoginForm
                identifierLabel={view.identifierLabel}
                identifierPlaceholder={view.identifierPlaceholder}
                transitionMessage={view.transitionMessage}
                buttonClass={view.buttonClass}
                inputFocusClass={view.inputFocusClass}
              />
            </div>
            {view.google && googleEnabled && (
              <div className="mt-5">
                <GoogleButton initialError={googleError} />
              </div>
            )}
            {signedIn && (
              <div className="mt-5 border-t border-white/10 pt-5">
                <LogoutButton variant="outline" className="min-h-10 w-full rounded-none border-white/20 bg-transparent text-white hover:bg-white/5" />
              </div>
            )}
            <nav aria-label="Otros accesos" className="mt-6 flex flex-wrap justify-center gap-x-6 border-t border-white/10 pt-3">
              {view.otherAccess.map((access) => (
                <Link
                  key={access.href}
                  href={access.href}
                  className="inline-flex min-h-10 items-center text-sm text-white/55 transition-colors hover:text-white"
                >
                  {access.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </main>
  );
}
