import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmUniEmailAction, resendUniEmailAction } from "@/lib/actions/uni-verification";

export const metadata: Metadata = {
  title: "Verificar correo UNI | Hult Prize at UNI",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const messages = {
  waiting: "Tu correo institucional está confirmado. Sigues en espera hasta que podamos formar un equipo.",
  assigned: "Tu correo institucional está confirmado y ya se formó tu equipo. Su inscripción quedó pendiente de revisión.",
  invalid: "Este enlace es inválido, ya se usó o caducó. Si todavía necesitas verificar tu correo, solicita otro enlace.",
  unavailable: "No pudimos verificar tu correo en este momento. Vuelve a abrir el enlace original para intentarlo otra vez.",
  requested: "Si el correo está inscrito y aún falta verificarlo, te llegará un enlace. Revisa también tu carpeta de spam.",
} as const;

export default async function VerifyUniPage({ searchParams }: { searchParams: Promise<{ token?: string | string[]; estado?: string | string[] }> }) {
  const { token, estado } = await searchParams;
  const message = typeof estado === "string" && Object.hasOwn(messages, estado)
    ? messages[estado as keyof typeof messages]
    : null;
  const hasToken = typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);

  return (
    <main className="mx-auto max-w-lg space-y-6 px-5 py-20">
      <h1 className="text-3xl font-bold">Verifica tu correo UNI</h1>
      {message && <p role="status">{message}</p>}
      {hasToken ? (
        <form action={confirmUniEmailAction} className="space-y-4">
          <p>Confirma tu correo institucional para que podamos asignarte un equipo desde la lista de espera.</p>
          <input type="hidden" name="token" value={token} />
          <Button type="submit" className="rounded-none">Confirmar correo</Button>
        </form>
      ) : estado !== "waiting" && estado !== "assigned" && (
        <form action={resendUniEmailAction} className="space-y-4">
          <label className="grid gap-2 text-sm">Correo institucional
            <Input name="email" type="email" required maxLength={254} autoComplete="email" className="rounded-none" />
          </label>
          <Button type="submit" className="rounded-none">Solicitar enlace</Button>
        </form>
      )}
      <Link href="/registro" className="inline-block underline underline-offset-4">Volver a inscripción</Link>
    </main>
  );
}
