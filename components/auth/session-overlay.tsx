"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import styles from "./session-overlay.module.css";

/**
 * Pantalla de transición al iniciar o cerrar sesión. Se monta en el body porque algunos contenedores (la tarjeta del
 * login) tienen transformaciones que romperían el posicionamiento fijo.
 */
export function SessionOverlay({ message }: { message: string }) {
  // Solo se monta tras una interacción del usuario; el guard evita fallos si se renderiza en el servidor.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div role="status" aria-live="polite" className={styles.overlay}>
      <Image
        src="/logos/ef-hult-uni-degradado.png"
        alt="Hult Prize at UNI 2027"
        width={381}
        height={258}
        className={`${styles.logo} h-24 w-auto object-contain`}
      />
      <div aria-hidden="true" className={styles.track}>
        <div className={styles.bar} />
      </div>
      <p className={styles.label}>{message}</p>
    </div>,
    document.body,
  );
}
