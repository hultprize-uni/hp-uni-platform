import styles from "./skeleton.module.css";

/** Bloque de carga; el tamaño y la forma los define quien lo usa con clases de Tailwind. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`${styles.shimmer} ${className}`} />;
}
