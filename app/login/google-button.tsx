"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { SessionOverlay } from "@/components/auth/session-overlay";
import {
  GOOGLE_CHANNEL,
  GOOGLE_DOMAIN,
  googleErrorMessage,
  parseGoogleResult,
  type GoogleError,
} from "@/lib/auth/google";
import { createClient } from "@/lib/supabase/client";

function openCenteredPopup() {
  const width = 500;
  const height = 640;
  const left = Math.round(window.screenX + Math.max(0, (window.outerWidth - width) / 2));
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - height) / 2));
  return window.open("", "hp-google", `popup,width=${width},height=${height},left=${left},top=${top}`);
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Acceso con Google en una ventana emergente, limitado a las cuentas institucionales de la directiva. */
export function GoogleButton({ initialError }: { initialError: GoogleError | null }) {
  const router = useRouter();
  const popupRef = useRef<Window | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState(initialError ? googleErrorMessage(initialError) : "");

  useEffect(() => {
    const channel = new BroadcastChannel(GOOGLE_CHANNEL);
    channel.onmessage = (event) => {
      const result = parseGoogleResult(event.data);
      popupRef.current = null;
      setWaiting(false);
      if (result !== "ok") {
        setError(googleErrorMessage(result));
        return;
      }
      setSignedIn(true);
      router.replace("/admin");
      router.refresh();
    };
    return () => channel.close();
  }, [router]);

  // Si se cierra la ventana de Google sin terminar, el botón vuelve a su estado inicial.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (popupRef.current?.closed) setWaiting(false);
    }, 500);
    return () => clearInterval(timer);
  }, [waiting]);

  async function signInWithGoogle() {
    if (waiting && popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus();
      return;
    }
    setError("");
    setWaiting(true);
    // La ventana se abre antes de cualquier espera para que el navegador no la bloquee.
    const popup = openCenteredPopup();
    popupRef.current = popup;
    try {
      const { data, error: oauthError } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
          queryParams: { hd: GOOGLE_DOMAIN, prompt: "select_account" },
        },
      });
      if (oauthError || !data.url) throw new Error("oauth");
      // Con la ventana emergente bloqueada, el acceso continúa en la misma pestaña.
      if (popup) popup.location.href = data.url;
      else window.location.assign(data.url);
    } catch {
      popup?.close();
      setWaiting(false);
      setError(googleErrorMessage("failed"));
    }
  }

  return (
    <div>
      <div aria-hidden="true" className="flex items-center gap-3 text-xs text-white/45">
        <span className="h-px flex-1 bg-white/15" />
        o
        <span className="h-px flex-1 bg-white/15" />
      </div>
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={signedIn}
        aria-busy={waiting}
        className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 border border-white/20 bg-white/[0.04] px-4 text-base font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/[0.09] disabled:opacity-60"
      >
        {waiting ? <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /> : <GoogleLogo />}
        {waiting ? "Esperando a Google..." : "Continuar con Google"}
      </button>
      <p className="mt-2 text-center text-xs leading-5 text-white/55">Solo cuentas @{GOOGLE_DOMAIN} de la directiva.</p>
      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-3 border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
            {error}
          </p>
        )}
      </div>
      {signedIn && <SessionOverlay message="Entrando al panel..." />}
    </div>
  );
}
