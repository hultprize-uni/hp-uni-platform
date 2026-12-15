import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";

import { RegisterTeamForm } from "@/components/forms/register-team-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRegistrationStatus } from "@/lib/registration/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inscripción | Hult Prize at UNI",
  description: "Inscríbete de forma individual o con tu equipo en Hult Prize at UNI.",
};

export default async function RegistroPage() {
  const status = await getRegistrationStatus();

  return (
    <>
      <SiteHeader showCta={false} />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pb-24 pt-32 sm:px-6"
      >
        <header className="flex flex-col gap-2">
          <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            Hult Prize at UNI
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Inscripción y postulación
          </h1>
          <p className="text-muted-foreground">
            {status.open
              ? "Completa los datos de cada integrante. Validamos la información mientras escribes."
              : "Consulta el estado actual de la convocatoria."}
          </p>
          <p className="text-sm text-muted-foreground">
            ¿Ya te inscribiste por tu cuenta y encontraste con quién competir?{" "}
            <Link href="/formar-equipo" className="font-medium text-brand-pink-3 underline underline-offset-4 hover:text-white">
              Armen su equipo
            </Link>
          </p>
        </header>

        {status.open ? (
          <RegisterTeamForm />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
                Inscripciones cerradas
              </CardTitle>
              <CardDescription>{status.message}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Cuando la organización habilite la convocatoria oficial, podrás registrar aquí tu
              postulación individual o en equipo.
            </CardContent>
            <CardFooter>
              <Link
                href="/"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Volver al inicio
              </Link>
            </CardFooter>
          </Card>
        )}
      </main>
      <SiteFooter showCta={false} />
    </>
  );
}
