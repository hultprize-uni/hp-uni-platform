"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { validateJuryLogin, validateLoginIdentifier, type FieldErrors } from "@/lib/auth/validation";
import { SessionOverlay } from "@/components/auth/session-overlay";
import { signIn, signInJury } from "./actions";

/** Tiempo para que la pantalla de transición aparezca antes de cambiar de página. */
const TRANSITION_MS = 350;

const inputBaseClass =
  "h-12 w-full border border-white/15 bg-white/[0.04] px-3.5 text-base text-white outline-none transition-colors placeholder:text-white/40 hover:border-white/25 focus-visible:bg-white/[0.07] focus-visible:outline-none! disabled:opacity-50 aria-invalid:border-destructive";

type Props = {
  /** El jurado ingresa con su nombre en lugar del correo. */
  jury?: boolean;
  identifierHelp?: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  transitionMessage: string;
  buttonClass: string;
  inputFocusClass: string;
  /** Muestra un ícono dentro de cada campo. */
  withIcons?: boolean;
  passwordLabel?: string;
  submitLabel?: string;
  /** Añade una flecha al botón de envío. */
  submitArrow?: boolean;
};

export function LoginForm({
  jury = false,
  identifierHelp,
  identifierLabel,
  identifierPlaceholder,
  transitionMessage,
  buttonClass,
  inputFocusClass,
  withIcons = false,
  passwordLabel = "Contraseña",
  submitLabel = "Ingresar",
  submitArrow = false,
}: Props) {
  const inputClassName = `${inputBaseClass} ${inputFocusClass} ${withIcons ? "pl-11" : ""}`;
  const iconClass = "pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-white/55";
  const IdentifierIcon = jury ? User : Mail;
  const router = useRouter();
  const submittingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    setFormError("");

    const fieldErrors = (jury ? validateJuryLogin : validateLoginIdentifier)(email.trim(), password);
    setErrors(fieldErrors);
    if (fieldErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (fieldErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    submittingRef.current = true;
    try {
      const result = await (jury ? signInJury : signIn)(email.trim(), password);
      if (result.error) setFormError(result.error);
      else if (result.path) {
        // Se conserva el estado de envío y la contraseña hasta que cambie la página, para que el formulario no
        // parezca reiniciado mientras carga el panel.
        setSignedIn(true);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        await new Promise((resolve) => setTimeout(resolve, reduced ? 0 : TRANSITION_MS));
        router.replace(result.path);
        router.refresh();
        return;
      }
    } catch {
      setFormError("No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.");
    }
    submittingRef.current = false;
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-2.5">
        <label htmlFor="email" className="text-sm font-medium text-white/85">
          {identifierLabel}
        </label>
        <div className="relative">
          {withIcons && <IdentifierIcon aria-hidden="true" className={iconClass} />}
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="text"
            inputMode={jury ? "text" : "email"}
            autoCapitalize={jury ? "characters" : "none"}
            spellCheck={false}
            autoComplete="username"
            placeholder={identifierPlaceholder}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            disabled={isSubmitting}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : identifierHelp ? "email-help" : undefined}
            className={inputClassName}
          />
        </div>
        {errors.email ? (
          <p id="email-error" className="text-sm text-red-300">
            {errors.email}
          </p>
        ) : (
          identifierHelp && (
            <p id="email-help" className="text-sm leading-6 text-white/60">
              {identifierHelp}
            </p>
          )
        )}
      </div>

      <div className="space-y-2.5">
        <label htmlFor="password" className="text-sm font-medium text-white/85">
          {passwordLabel}
        </label>
        <div className="relative">
          {withIcons && <Lock aria-hidden="true" className={iconClass} />}
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            onKeyUp={(event) => setCapsLock(event.getModifierState("CapsLock"))}
            onBlur={() => setCapsLock(false)}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            disabled={isSubmitting}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={`${inputClassName} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
            className="absolute right-1 top-1/2 flex size-10 focus-visible:outline-offset-[-2px]! -translate-y-1/2 items-center justify-center text-white/55 transition-colors hover:text-white"
          >
            {showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
          </button>
        </div>
        {errors.password && (
          <p id="password-error" className="text-sm text-red-300">
            {errors.password}
          </p>
        )}
        {capsLock && !jury && !errors.password && (
          <p className="text-sm text-brand-yellow">Las mayúsculas están activadas.</p>
        )}
      </div>

      <div aria-live="polite">
        {formError && (
          <p role="alert" className=" border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-red-200">
            {formError}
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className={`min-h-12 w-full rounded-none text-base font-semibold ${buttonClass}`}
      >
        {signedIn ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          isSubmitting && <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
        )}
        {signedIn ? "Listo" : isSubmitting ? "Verificando..." : submitLabel}
        {submitArrow && !isSubmitting && !signedIn && <ArrowRight aria-hidden="true" className="size-4" />}
      </Button>
      {signedIn && <SessionOverlay message={transitionMessage} />}
    </form>
  );
}
