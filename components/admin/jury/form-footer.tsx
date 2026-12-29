import { Loader2 } from "lucide-react";
import { BUTTON } from "../ui";

type Props = { error: string | null; pending: boolean; label: string; disabled?: boolean; danger?: boolean };

/** Cierre de los formularios en ventana: error y botón de envío con su espera. */
export function FormFooter({ error, pending, label, disabled = false, danger = false }: Props) {
  return (
    <>
      {error && (
        <p role="alert" className="mt-4 text-sm leading-6 text-[#ff9aa0]">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end">
        <button type="submit" disabled={pending || disabled} aria-busy={pending} className={`${danger ? BUTTON.danger : BUTTON.primary} max-sm:w-full`}>
          {pending ? "Guardando..." : label}
          {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
        </button>
      </div>
    </>
  );
}
