import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { LogoutButton } from "@/components/auth/logout-button";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { GoogleButton } from "./google-button";
import type { GoogleError } from "@/lib/auth/google";
import styles from "./login.module.css";

type Props = {
  unauthorized: boolean;
  isApplicant: boolean;
  signedIn: boolean;
  googleEnabled: boolean;
  googleError: GoogleError | null;
};

/** Pantalla de acceso: presentacional, sin acceso a la sesión. */
export function LoginScreen({ unauthorized, isApplicant, signedIn, googleEnabled, googleError }: Props) {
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
        <div className={`${styles.card} w-full max-w-md border border-white/15 bg-[#201d2e]/95 p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] sm:p-8`}>
          <div className="flex flex-col items-center text-center">
            <span
              aria-hidden="true"
              className="flex size-14 items-center justify-center border border-brand-pink/30 bg-brand-pink/15 text-brand-pink-3"
            >
              <ShieldCheck className="size-7" />
            </span>
            <h1 className="mt-5 text-balance text-3xl font-bold tracking-tight sm:text-[2rem]">Panel administrativo</h1>
            <p className="mt-2 text-sm leading-6 text-white/65">Acceso exclusivo para administradores.</p>
            <p className="mt-0.5 text-sm leading-6 text-white/65">Ingresa con tu correo o tu código UNI.</p>
          </div>
          {unauthorized && (
            <p role="alert" className="mt-5 border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
              Tu cuenta no tiene permiso para acceder al panel administrativo.
            </p>
          )}
          {isApplicant && (
            <p className="mt-5 border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white/70">
              Tu cuenta de postulante no tiene acceso al panel administrativo.
            </p>
          )}
          <div className="mt-6">
            <LoginForm />
          </div>
          {googleEnabled && (
            <div className="mt-5">
              <GoogleButton initialError={googleError} />
            </div>
          )}
          {signedIn && (
            <div className="mt-5 border-t border-white/10 pt-5">
              <LogoutButton variant="outline" className="min-h-10 w-full rounded-none border-white/20 bg-transparent text-white hover:bg-white/5" />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
