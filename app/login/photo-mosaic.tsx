"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { drawMosaic, TRANSITION_TOTAL_MS } from "./mosaic-canvas";
import styles from "./participant.module.css";

/** `focus` es el punto horizontal (0 a 1) que debe permanecer visible al recortar. */
export type MosaicPhoto = { src: string; alt: string; focus: number; caption: string };

const PARTICIPANT_PHOTOS: MosaicPhoto[] = [
  { src: "/fotos/DSC05426.webp", alt: "Tres participantes sonríen sentados en el auditorio", focus: 0.47, caption: "Aquí empieza tu equipo." },
  { src: "/fotos/proyecto-3.webp", alt: "Una participante presenta su propuesta ante el público", focus: 0.53, caption: "Tu idea merece escucharse." },
  { src: "/fotos/hero-3.webp", alt: "La comunidad celebra reunida frente al escenario de la UNI", focus: 0.5, caption: "Toda una comunidad contigo." },
  { src: "/fotos/proyecto-1.webp", alt: "Un participante expone su proyecto en el escenario", focus: 0.42, caption: "Del aula al escenario." },
  { src: "/fotos/ganador-1.webp", alt: "Un equipo ganador posa con sus diplomas en el escenario", focus: 0.45, caption: "El próximo puede ser tu equipo." },
];

const HOLD_MS = 6000;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Fotos del evento sobre la cuadrícula de la landing. El borde que toca el formulario se deshace en celdas y cada
 * foto nueva se arma celda por celda desde ese borde.
 */
export function PhotoMosaic({
  photos = PARTICIPANT_PHOTOS,
  label = "Fotos de la comunidad Hult Prize at UNI",
  mirrored = false,
}: {
  /** Debe ser una referencia estable: el lienzo la lee al montarse. */
  photos?: MosaicPhoto[];
  label?: string;
  /** El formulario está a la derecha de las fotos. */
  mirrored?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [slide, setSlide] = useState({ current: 0, previous: -1 });
  const [paused, setPaused] = useState(false);
  // La rotación también se detiene mientras el foco del teclado está en los controles.
  const [focused, setFocused] = useState(false);
  const rotating = !paused && !focused;
  const slideRef = useRef(slide);
  const pausedRef = useRef(paused);
  const restartRef = useRef(true);
  const redrawRef = useRef<() => void>(() => {});

  const show = useCallback((next: number) => {
    setSlide((value) => (value.current === next ? value : { current: next, previous: value.current }));
  }, []);

  useEffect(() => {
    slideRef.current = slide;
    restartRef.current = true;
    redrawRef.current();
  }, [slide]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!rotating || prefersReducedMotion()) return;
    const timer = setTimeout(() => show((slide.current + 1) % photos.length), HOLD_MS);
    return () => clearTimeout(timer);
  }, [slide, rotating, show, photos]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const reduced = prefersReducedMotion();
    const pointer = { x: -1000, y: -1000 };
    let frame = 0;
    let startedAt = 0;
    // Reloj del movimiento ambiental; se detiene al pausar.
    let clock = 0;
    let slideClock = 0;
    let last = performance.now();
    let width = 0;
    let height = 0;
    let wide = false;

    const images = photos.map(() => new window.Image());
    // Cada foto se descarga cuando está por mostrarse.
    const load = (index: number) => {
      const image = images[index];
      if (image.getAttribute("src")) return;
      image.decoding = "async";
      image.onload = () => redrawRef.current();
      image.src = photos[index].src;
    };

    const render = (now: number) => {
      if (!pausedRef.current && !reduced) clock += Math.min(now - last, 100);
      last = now;
      const { current, previous } = slideRef.current;
      load(current);
      const ready = images[current].complete && images[current].naturalWidth > 0;
      // La transición empieza cuando la foto está disponible.
      if (restartRef.current && ready) {
        restartRef.current = false;
        startedAt = now;
        slideClock = clock;
      }
      if (!ready) return;
      load((current + 1) % photos.length);
      drawMosaic(context, {
        width,
        height,
        wide,
        mirrored,
        current: { image: images[current], focus: photos[current].focus },
        previous: previous >= 0 ? { image: images[previous], focus: photos[previous].focus } : null,
        since: reduced ? TRANSITION_TOTAL_MS : now - startedAt,
        drift: reduced ? 0 : clock - slideClock,
        clock,
        pointer,
      });
    };

    const loop = (now: number) => {
      render(now);
      frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      wide = window.matchMedia("(min-width: 1024px)").matches;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      render(performance.now());
    };

    const track = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };

    redrawRef.current = () => render(performance.now());
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (!reduced) {
      window.addEventListener("pointermove", track, { passive: true });
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", track);
      redrawRef.current = () => {};
    };
  }, [photos, mirrored]);

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label={label}
      className="absolute inset-0"
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <canvas ref={canvasRef} role="img" aria-label={photos[slide.current].alt} className="absolute inset-0 size-full" />
      <div className={`absolute inset-x-0 bottom-10 flex flex-col items-end px-5 sm:px-8 lg:bottom-0 lg:px-12 lg:pb-10 ${mirrored ? "lg:items-start" : ""}`}>
        <div aria-live={rotating ? "off" : "polite"}>
          <p key={slide.current} className={`${styles.caption} max-w-[15ch] text-balance text-right text-2xl font-bold leading-[1.08] tracking-tight sm:text-3xl lg:text-5xl xl:text-6xl ${mirrored ? "lg:text-left" : ""}`}>
            {photos[slide.current].caption}
          </p>
        </div>
        <div className="mt-2 flex items-center lg:mt-5">
          {photos.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => show(index)}
              aria-label={`Mostrar foto ${index + 1} de ${photos.length}`}
              aria-pressed={slide.current === index}
              className="group flex h-10 w-8 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className={`block size-2.5 transition-[transform,background-color] duration-300 ${
                  slide.current === index ? "scale-150 bg-brand-pink" : "bg-white/55 group-hover:bg-white"
                }`}
              />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Reanudar las fotos" : "Pausar las fotos"}
            className="ml-2 flex size-10 items-center justify-center text-white/75 transition-colors hover:text-white motion-reduce:hidden"
          >
            {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
