import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/auth/logout-button";
import { LoginBackdrop } from "./login-backdrop";
import { LoginForm } from "./login-form";
import { LoginShowcase } from "./login-showcase";
import styles from "./login.module.css";

type Props = { unauthorized: boolean; isApplicant: boolean; signedIn: boolean };

/** Pantalla de acceso: presentacional, sin acceso a la sesión. */
export function LoginScreen({ unauthorized, isApplicant, signedIn }: Props) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-brand-ink text-white">
      <LoginBackdrop />
      <header className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <BrandLogo />
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm text-white/65 transition-colors hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al sitio
        </Link>
      </header>

      <div className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-5 pb-12 pt-2 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <LoginShowcase />
        <div className={`${styles.card} mx-auto w-full max-w-md rounded-xl border border-white/15 bg-[#201d2e]/90 p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] sm:p-8 lg:ml-auto lg:mr-0`}>
          <h1 className="text-balance text-2xl font-bold tracking-tight sm:text-3xl">Iniciar sesión</h1>
          <p className="mt-2 text-sm leading-6 text-white/65">
            Acceso para la administración y el jurado. Ingresa con tu correo o tu código UNI.
          </p>
          {unauthorized && (
            <p role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
              Tu cuenta no tiene permiso para acceder a estos paneles.
            </p>
          )}
          {isApplicant && (
            <p className="mt-5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-white/70">
              Tu cuenta de postulante no tiene acceso a los paneles de jurado o administración.
            </p>
          )}
          <div className="mt-6">
            <LoginForm />
          </div>
          {signedIn && (
            <div className="mt-5 border-t border-white/10 pt-5">
              <LogoutButton variant="outline" className="min-h-10 w-full border-white/20 bg-transparent text-white hover:bg-white/5" />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
