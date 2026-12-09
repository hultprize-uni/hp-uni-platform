import Image from "next/image";
import styles from "./login.module.css";

/** Fondo del acceso: campus de la UNI en movimiento lento, rejilla y orbes de color de la landing. */
export function LoginBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-brand-ink">
      <Image
        src="/campus/uni-edificio-principal.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className={`${styles.photo} object-cover opacity-70 [filter:grayscale(.5)_saturate(.6)_brightness(.7)]`}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-ink/60 via-brand-ink/30 to-brand-ink/95" />
      <div className={`${styles.grid} absolute inset-0`} />
      <div className={styles.orbPink} />
      <div className={styles.orbCyan} />
    </div>
  );
}
