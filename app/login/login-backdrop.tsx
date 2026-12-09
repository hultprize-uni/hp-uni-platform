import styles from "./login.module.css";

/** Fondo del acceso: degradado de la paleta en desplazamiento lento, rejilla y orbes de color. */
export function LoginBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`${styles.base} absolute inset-0`} />
      <div className={`${styles.grid} absolute inset-0`} />
      <div className={styles.orbPink} />
      <div className={styles.orbPurple} />
      <div className={styles.orbCyan} />
    </div>
  );
}
