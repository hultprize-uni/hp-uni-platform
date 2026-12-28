import type { Metadata } from "next";
import { CircleCheck, Clock, Link2Off, UsersRound } from "lucide-react";
import { Message } from "@/components/matchmaking/message";
import { PublicShell } from "@/components/matchmaking/public-shell";
import { ResponseButtons } from "@/components/matchmaking/response-buttons";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "@/lib/matchmaking/profile";
import { formatDeadline, type InvitationKind } from "@/lib/matchmaking/proposal";
import { getInvitation, type InvitationView } from "@/lib/queries/matchmaking";

// El token de la dirección es la credencial de la persona: la página no se indexa ni envía su URL a otros sitios.
export const metadata: Metadata = {
  title: "Tu propuesta de equipo | Hult Prize at UNI",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const COPY: Record<InvitationKind, { title: string; list: string; accept: string; privacy: string }> = {
  SUGERIDA: {
    title: "Te proponemos un equipo",
    list: "Tus posibles compañeros",
    accept: "Sí, me uno",
    privacy: "Tu correo y celular se comparten solo si el equipo llega a formarse.",
  },
  ACORDADA: {
    title: "Confirma tu equipo",
    list: "Tus compañeros",
    accept: "Sí, me uno",
    privacy: "Tu correo y celular se comparten solo si el equipo llega a formarse.",
  },
  UNIRSE: {
    title: "Un equipo tiene un lugar para ti",
    list: "Quienes ya están en el equipo",
    accept: "Sí, me uno",
    privacy: "Tu correo y celular se comparten solo si llegas a unirte.",
  },
  SUMAR: {
    title: "¿Sumas a esta persona a tu equipo?",
    list: "Quién se sumaría",
    accept: "Sí, que se sume",
    privacy: "Los datos de contacto se comparten solo si ambas partes aceptan.",
  },
};

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await getInvitation(token);
  return (
    <PublicShell>
      <Content invitation={invitation} token={token} />
    </PublicShell>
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
  const { state, kind, name, teamName } = invitation;
  const leading = kind === "SUMAR";
  const copy = COPY[kind];

  if (state === "FORMADA") {
    return (
      <Message icon={CircleCheck} tone="success" title={leading ? "Tu equipo creció" : "Ya tienes equipo"}>
        «{teamName}» quedó confirmado. Te enviamos por correo los datos de contacto.
      </Message>
    );
  }
  if (state === "RECHAZADA") {
    return (
      <Message icon={UsersRound} title="Entendido">
        {leading
          ? `No se sumará nadie a «${teamName}» por ahora.`
          : `No te unirás a «${teamName}». Sigues en la lista y podemos proponerte otro equipo.`}
      </Message>
    );
  }
  if (state === "CERRADA") {
    return (
      <Message icon={Clock} title="Esta propuesta ya se cerró">
        No tienes que hacer nada.{leading ? "" : " Si sigues sin equipo, te escribiremos con otra propuesta."}
      </Message>
    );
  }
  if (state === "ACEPTADA") {
    return (
      <>
        <Message icon={CircleCheck} tone="success" title="¡Aceptaste!">
          Te avisaremos por correo cuando haya respuesta, a más tardar el {formatDeadline(invitation.expiresAt)}.
        </Message>
        <Teammates title={copy.list} teammates={invitation.teammates} />
      </>
    );
  }

  return (
    <>
      <p className="text-sm text-white/65">Hola {name},</p>
      <h1 className="mt-1 text-balance text-3xl font-bold leading-tight">{copy.title}</h1>
      <p className="mt-2 break-words text-lg text-brand-pink-3">{teamName}</p>

      <Teammates title={copy.list} teammates={invitation.teammates} />

      <div className="mt-6">
        <ResponseButtons token={token} acceptLabel={copy.accept} />
      </div>
      <p className="mt-4 text-center text-sm leading-6 text-white/55">
        Responde antes del {formatDeadline(invitation.expiresAt)}. {copy.privacy}
      </p>
    </>
  );
}

function Teammates({ title, teammates }: { title: string; teammates: InvitationView["teammates"] }) {
  return (
    <section aria-labelledby="teammates-heading" className="mt-6">
      <h2 id="teammates-heading" className="text-sm font-semibold text-white/70">
        {title}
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
