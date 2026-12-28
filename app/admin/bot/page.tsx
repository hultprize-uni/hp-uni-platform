import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getBotKnowledge, getWebsiteFacts } from "@/lib/bot/context";
import { listUnansweredQuestions } from "@/lib/bot/handle";
import { BotConnection } from "./bot-connection";
import { BotEditor } from "./bot-editor";

export const metadata: Metadata = { title: "Bot de WhatsApp" };
// La prueba del bot espera la respuesta del modelo.
export const maxDuration = 60;

const dateTime = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });

export default async function AdminBotPage() {
  await requireRole("ADMIN");
  const [{ knowledge, version }, facts, unanswered] = await Promise.all([
    getBotKnowledge(),
    getWebsiteFacts(),
    listUnansweredQuestions(),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-white">Bot de WhatsApp</h1>
      <p className="mt-3 text-sm leading-relaxed text-white/75">
        El bot lee este texto completo antes de cada respuesta y solo contesta con lo que encuentra aquí y en la web.
        Escribe con tus palabras o pega un documento: no hace falta un formato especial. Los cambios se aplican al guardar.
      </p>
      <section className="mt-8 border border-white/15 p-5">
        <h2 className="text-xl font-semibold text-white">Conexión</h2>
        <Suspense fallback={<p className="mt-4 text-sm text-white/65">Consultando el estado…</p>}>
          <BotConnection enabled={knowledge.enabled} />
        </Suspense>
      </section>
      <BotEditor knowledge={knowledge} version={version} />

      <section className="mt-12 border-t border-white/20 pt-6">
        <h2 className="text-xl font-semibold text-white">Consultas sin respuesta</h2>
        <p className="mt-2 text-sm text-white/75">
          Lo que preguntaron y el bot no encontró. Agrega el dato en la información para que lo responda la próxima vez.
        </p>
        {unanswered.length ? (
          <ul className="mt-4 divide-y divide-white/15 border border-white/15">
            {unanswered.map((item) => (
              <li key={item.id} className="p-4">
                <p className="break-words text-sm text-white">{item.question}</p>
                <p className="mt-1 text-xs text-white/65">{dateTime.format(item.createdAt)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-white/65">No hay consultas pendientes.</p>
        )}
      </section>

      <details className="mt-12 border-t border-white/20 pt-6">
        <summary className="cursor-pointer text-xl font-semibold text-white">Datos que toma de la web</summary>
        <p className="mt-2 text-sm text-white/75">
          Se actualizan solos cuando cambias el bootcamp o el cronograma en Contenido. No los repitas en el texto.
        </p>
        <pre className="mt-4 whitespace-pre-wrap break-words border border-white/15 p-4 font-sans text-sm text-white/75">{facts}</pre>
      </details>
    </main>
  );
}
