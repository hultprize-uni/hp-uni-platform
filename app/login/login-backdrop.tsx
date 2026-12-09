"use client";

import { useEffect, useRef } from "react";
import styles from "./login.module.css";

/** Interpolación por fotograma: cuanto menor, más suave y lenta la respuesta al cursor. */
const EASING = 0.08;

/**
 * Fondo del acceso: degradado de la paleta en desplazamiento lento, rejilla y orbes de color. Un foco de luz y un
 * leve paralaje siguen al cursor; en pantallas táctiles o con movimiento reducido el fondo queda estático.
 */
export function LoginBackdrop() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = { x: 0.5, y: 0.4 };
    const current = { x: 0.5, y: 0.4 };
    let frame = 0;

    function paint() {
      current.x += (target.x - current.x) * EASING;
      current.y += (target.y - current.y) * EASING;
      element!.style.setProperty("--mx", `${(current.x * 100).toFixed(2)}%`);
      element!.style.setProperty("--my", `${(current.y * 100).toFixed(2)}%`);
      element!.style.setProperty("--px", (current.x * 2 - 1).toFixed(3));
      element!.style.setProperty("--py", (current.y * 2 - 1).toFixed(3));
      const settled = Math.abs(target.x - current.x) < 0.0005 && Math.abs(target.y - current.y) < 0.0005;
      frame = settled ? 0 : requestAnimationFrame(paint);
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      target.x = event.clientX / window.innerWidth;
      target.y = event.clientY / window.innerHeight;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`${styles.base} absolute inset-0`} />
      <div className={`${styles.grid} absolute inset-0`} />
      <div className={`${styles.parallax} absolute inset-0`}>
        <div className={styles.orbPink} />
        <div className={styles.orbPurple} />
        <div className={styles.orbCyan} />
      </div>
      <div className={`${styles.spot} absolute inset-0`} />
    </div>
  );
}
