import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { RegisterTeamForm } from "@/components/forms/register-team-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getContactInfo } from "@/lib/queries/public";

export const metadata: Metadata = {
  title: "Inscripción | Hult Prize at UNI",
  description: "Inscríbete de forma individual o con tu equipo en Hult Prize at UNI.",
};

export default async function RegistroPage() {
  await connection();
  const { email, whatsappUrl } = await getContactInfo();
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
            Completa los datos de cada integrante. Validamos la información mientras escribes.
          </p>
          <p className="text-sm text-muted-foreground">
            ¿Ya te inscribiste por tu cuenta y encontraste con quién competir?{" "}
            <Link href="/formar-equipo" className="font-medium text-brand-pink-3 underline underline-offset-4 hover:text-white">
              Armen su equipo
            </Link>
          </p>
        </header>

        <RegisterTeamForm contactEmail={email} whatsappUrl={whatsappUrl} />
      </main>
      <SiteFooter showCta={false} />
    </>
  );
}
