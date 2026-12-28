"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveBotKnowledgeAction, testBotAction } from "@/lib/actions/admin/bot";
import type { BotReply } from "@/lib/bot/answer";
import { MAX_KNOWLEDGE_LENGTH, type BotKnowledge } from "@/lib/bot/knowledge";

const input = "w-full border border-white/25 bg-brand-ink px-3 py-2 text-white";
const primary = "min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60";
const secondary = "min-h-11 border border-white/25 px-5 text-sm text-white hover:bg-white/10 disabled:opacity-45";

export function BotEditor({ knowledge, version }: { knowledge: BotKnowledge; version: string }) {
  const router = useRouter();
  const [text, setText] = useState(knowledge.text);
  const [enabled, setEnabled] = useState(knowledge.enabled);
  const [saved, setSaved] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<BotReply | null>(null);
  const [testError, setTestError] = useState("");
  const [testing, startTesting] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    setSaved(null);
    startSaving(async () => {
      const result = await saveBotKnowledgeAction({ enabled, text }, version);
      setSaved({ ok: result.success, message: result.message });
      if (result.success) router.refresh();
    });
  }

  function test(event: React.FormEvent) {
    event.preventDefault();
    setReply(null);
    setTestError("");
    startTesting(async () => {
      const result = await testBotAction({ question, text });
      if (result.success) setReply(result.data ?? null);
      else setTestError(result.message);
    });
  }

  return (
    <>
      <form onSubmit={save} className="mt-8">
        <fieldset disabled={saving} className="space-y-5">
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-brand-pink"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
            />
            <span>
              <span className="font-semibold text-white">Bot activo</span>
              <span className="block text-white/75">En pausa, avisa que no está disponible e indica el correo de contacto.</span>
            </span>
          </label>
          <label className="grid gap-2 text-sm">
            Información del bot
            <textarea
              className={input}
              rows={22}
              required
              maxLength={MAX_KNOWLEDGE_LENGTH}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className={primary}>{saving ? "Guardando…" : "Guardar"}</button>
            {saved && (
              <p role={saved.ok ? "status" : "alert"} className={saved.ok ? "text-sm text-brand-cyan" : "text-sm text-brand-pink-3"}>
                {saved.message}
              </p>
            )}
          </div>
        </fieldset>
      </form>

      <form onSubmit={test} className="mt-12 space-y-4 border-t border-white/20 pt-6">
        <h2 className="text-xl font-semibold text-white">Probar una consulta</h2>
        <p className="text-sm text-white/75">Usa el texto de arriba aunque no lo hayas guardado. No envía nada por WhatsApp.</p>
        <label className="grid gap-2 text-sm">
          Consulta
          <input
            className={input}
            required
            maxLength={1000}
            placeholder="¿Cuándo es la semifinal?"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        <button type="submit" className={secondary} disabled={testing}>{testing ? "Consultando…" : "Probar"}</button>
        <div aria-live="polite">
          {reply && (
            <div className="border border-white/15 p-4 text-sm">
              <p className="whitespace-pre-wrap break-words text-white">{reply.answer}</p>
              {!reply.covered && <p className="mt-3 text-brand-pink-3">Falta información para responder esta consulta.</p>}
            </div>
          )}
          {testError && <p className="text-sm text-brand-pink-3">{testError}</p>}
        </div>
      </form>
    </>
  );
}
