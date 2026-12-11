import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CircleCheck, Clock, Link2Off, UsersRound } from "lucide-react";
import { ResponseButtons } from "@/components/matchmaking/response-buttons";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "@/lib/matchmaking/profile";
import { formatDeadline } from "@/lib/matchmaking/proposal";
import { getInvitation, type InvitationView } from "@/lib/queries/matchmaking";
import { CONTACT_CHANNELS } from "@/lib/site-config";

// El token de la dirección es la credencial de la persona: la página no se indexa ni envía su URL a otros sitios.
export const metadata: Metadata = {
  title: "Tu propuesta de equipo | Hult Prize at UNI",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await getInvitation(token);
  const email = CONTACT_CHANNELS.email;

  return (
    <div className="flex min-h-dvh flex-col bg-brand-ink text-white">
      <header className="mx-auto w-full max-w-md px-5 pt-6">
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className="h-14 w-auto object-contain"
          />
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-8">
        <Content invitation={invitation} token={token} />
        {email && (
          <p className="mt-10 text-center text-sm text-white/55">
            ¿Dudas? Escríbenos a{" "}
            <a href={`mailto:${email}`} className="break-all text-brand-pink-3 underline underline-offset-4 hover:text-white">
              {email}
            </a>
          </p>
        )}
      </main>
    </div>
  );
}

function Content({ invitation, token }: { invitation: InvitationView | null; token: string }) {
  if (!invitation) {
    return (
      <Message icon={Link2Off} title="Este enlace no funciona">
        Revisa que esté completo. Si recibiste un correo más reciente, usa el enlace de ese.
      </Message>
    );
  }
  const { state, name, teamName } = invitation;

  if (state === "FORMADA") {
    return (
      <Message icon={CircleCheck} tone="success" title="Tu equipo está formado">
        Ya eres parte de «{teamName}». Te enviamos por correo los datos de contacto de tu equipo.
      </Message>
    );
  }
  if (state === "RECHAZADA") {
    return (
      <Message icon={UsersRound} title="Entendido">
        No te unirás a «{teamName}». Sigues en la lista y podemos proponerte otro equipo.
      </Message>
    );
  }
  if (state === "CERRADA") {
    return (
      <Message icon={Clock} title="Esta propuesta ya se cerró">
        No tienes que hacer nada. Si sigues sin equipo, te escribiremos con otra propuesta.
      </Message>
    );
  }
  if (state === "ACEPTADA") {
    return (
      <>
        <Message icon={CircleCheck} tone="success" title="¡Aceptaste!">
          Te avisaremos por correo cuando respondan los demás, a más tardar el {formatDeadline(invitation.expiresAt)}.
        </Message>
        <Teammates teammates={invitation.teammates} />
      </>
    );
  }

  return (
    <>
      <p className="text-sm text-white/65">Hola {name},</p>
      <h1 className="mt-1 text-balance text-3xl font-bold leading-tight">
        {invitation.suggested ? "Te proponemos un equipo" : "Confirma tu equipo"}
      </h1>
      <p className="mt-2 break-words text-lg text-brand-pink-3">{teamName}</p>

      <Teammates teammates={invitation.teammates} />

      <div className="mt-6">
        <ResponseButtons token={token} />
      </div>
      <p className="mt-4 text-center text-sm leading-6 text-white/55">
        Responde antes del {formatDeadline(invitation.expiresAt)}. Tu correo y celular se comparten solo si el equipo
        llega a formarse.
      </p>
    </>
  );
}

function Teammates({ teammates }: { teammates: InvitationView["teammates"] }) {
  return (
    <section aria-labelledby="teammates-heading" className="mt-6">
      <h2 id="teammates-heading" className="text-sm font-semibold text-white/70">
        Tus posibles compañeros
      </h2>
      <ul className="mt-2 divide-y divide-white/10 rounded border border-white/10 bg-[#201d2e]">
        {teammates.map((mate, index) => (
          <li key={index} className="px-4 py-3.5">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{mate.name}</span>
              {mate.skill && (
                <span className="rounded-full bg-brand-pink/15 px-2.5 py-0.5 text-xs font-medium text-brand-pink-3">
                  {labelFor(SKILLS, mate.skill)}
                </span>
              )}
            </p>
            {mate.interests.length > 0 && (
              <p className="mt-1 text-sm leading-6 text-white/70">
                Le interesa: {mate.interests.map((value) => labelFor(INTERESTS, value)).join(", ")}
              </p>
            )}
            {mate.availability.length > 0 && (
              <p className="text-sm leading-6 text-white/70">
                Puede: {mate.availability.map((value) => labelFor(AVAILABILITY, value)).join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Message({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: typeof Clock;
  title: string;
  tone?: "success";
  children: React.ReactNode;
}) {
  return (
    <div role="status" className="text-center">
      <Icon aria-hidden="true" className={`mx-auto size-12 ${tone === "success" ? "text-[#4ade9a]" : "text-white/45"}`} />
      <h1 className="mt-4 text-balance text-2xl font-bold leading-tight">{title}</h1>
      <p className="mt-3 break-words leading-7 text-white/70">{children}</p>
    </div>
  );
}
