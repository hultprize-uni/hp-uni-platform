import Image from "next/image";
import styles from "./login.module.css";

const PHOTOS = [
  { src: "/fotos/hero-3.webp", alt: "Participantes saludan frente al escenario en la UNI" },
  { src: "/fotos/proyecto-3.webp", alt: "Una participante presenta su propuesta ante el público" },
  { src: "/fotos/hero-1.webp", alt: "La comunidad reunida frente al escenario de la UNI" },
];

/** Panel de marca del acceso en pantallas anchas: mensaje de la landing y fotos de la comunidad que se alternan. */
export function LoginShowcase() {
  return (
    <div className="hidden max-w-xl flex-col justify-center lg:flex">
      <h2 className="text-balance text-5xl font-bold leading-[1.08] tracking-tight text-white xl:text-6xl">
        Tu idea. Tu equipo. <span className="text-brand-pink">Tu impacto.</span>
      </h2>
      <p className="mt-5 max-w-md text-pretty text-lg leading-relaxed text-white/70">
        Panel de la organización de Hult Prize at UNI para revisar postulaciones y acompañar a los equipos.
      </p>
      <div className="relative mt-9 aspect-[16/10] w-full max-w-md overflow-hidden rounded-lg border border-white/15 bg-[#201d2e]">
        {PHOTOS.map((photo) => (
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="28rem"
            className={`${styles.slide} object-cover [filter:saturate(.8)_contrast(1.04)_brightness(.92)]`}
          />
        ))}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-ink/70 via-transparent to-transparent" />
      </div>
    </div>
  );
}
