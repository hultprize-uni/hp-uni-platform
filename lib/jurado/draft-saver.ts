// Guardado automático del borrador: agrupa los cambios seguidos y envía de a uno, para que un guardado antiguo
// nunca termine después de uno más reciente.

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Options<T> = {
  /** Envía el borrador; devuelve el mensaje de error o null si se guardó. */
  send: (value: T) => Promise<string | null>;
  onStatus: (status: SaveStatus, message?: string) => void;
  delay?: number;
};

const CONNECTION_ERROR = "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.";

export function createDraftSaver<T>({ send, onStatus, delay = 900 }: Options<T>) {
  let pending: { value: T } | null = null;
  let sending = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<boolean> = Promise.resolve(true);

  async function run(): Promise<boolean> {
    if (!pending) return true;
    const current = pending;
    pending = null;
    sending = true;
    onStatus("saving");
    const error = await send(current.value).catch(() => CONNECTION_ERROR);
    sending = false;
    if (error) {
      // El valor fallido se conserva, salvo que ya exista uno más reciente por enviar.
      pending ??= current;
      onStatus("error", error);
      return false;
    }
    onStatus(pending ? "saving" : "saved");
    return true;
  }

  /** Envía de inmediato lo pendiente; resuelve en true si todo quedó guardado. */
  function flush(): Promise<boolean> {
    clearTimeout(timer);
    chain = chain.then(run);
    return chain;
  }

  return {
    queue(value: T) {
      pending = { value };
      onStatus("saving");
      clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
    hasUnsaved: () => pending !== null || sending,
  };
}
