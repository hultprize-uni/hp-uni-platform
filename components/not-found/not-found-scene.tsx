'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { ArrowRight, CalendarDays } from 'lucide-react'
import styles from './not-found.module.css'

// Posiciones fijas (no aleatorias) para que el servidor y el cliente rendericen lo mismo.
const STARS = Array.from({ length: 28 }, (_, i) => {
  const a = (i * 9301 + 49297) % 233280
  const b = (i * 7919 + 104729) % 233280
  return {
    left: `${(a / 233280) * 100}%`,
    top: `${(b / 233280) * 100}%`,
    size: `${2 + (i % 3)}px`,
    duration: `${3 + (i % 5)}s`,
    delay: `${(i % 7) * 0.6}s`,
  }
})

export function NotFoundScene() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const onMove = (event: PointerEvent) => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const rect = el.getBoundingClientRect()
        const x = event.clientX - rect.left
        const y = event.clientY - rect.top
        el.style.setProperty('--mx', `${x}px`)
        el.style.setProperty('--my', `${y}px`)
        // Valores de -1 a 1 para el paralaje del numero.
        el.style.setProperty('--px', String((x / rect.width - 0.5) * 2))
        el.style.setProperty('--py', String((y / rect.height - 0.5) * 2))
      })
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <main ref={ref} className={styles.scene}>
      <div aria-hidden="true" className={styles.grid} />
      <div aria-hidden="true" className={styles.spot} />
      <div aria-hidden="true" className={`${styles.orb} ${styles.orbPink}`} />
      <div aria-hidden="true" className={`${styles.orb} ${styles.orbCyan}`} />
      {STARS.map((star, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.star}
          style={{ left: star.left, top: star.top, '--s': star.size, '--d': star.duration, '--delay': star.delay } as React.CSSProperties}
        />
      ))}

      <div className={styles.content}>
        <Link href="/" aria-label="Hult Prize at UNI, ir al inicio">
          <Image src="/logos/ef-hult-uni-degradado.png" alt="" width={381} height={258} priority className="h-20 w-auto object-contain" />
        </Link>

        <h1 className="sr-only">Error 404: página no encontrada</h1>
        <div aria-hidden="true" className={`${styles.digits} mt-6`}>
          <span className={styles.digit}>4</span>
          <span className={styles.planet}>
            <span className={styles.planetCore} />
            <span className={styles.ring} />
          </span>
          <span className={styles.digit}>4</span>
        </div>

        <div className={`${styles.copy} mt-8 max-w-xl`}>
          <p className="text-balance text-2xl font-bold tracking-tight sm:text-4xl">Esta idea se perdió en el camino</p>
          <p className="mt-3 text-pretty text-base leading-relaxed text-white/70 sm:text-lg">
            La página que buscas no existe o cambió de lugar. Las buenas ideas igual encuentran su rumbo: volvamos al inicio.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              href="/"
              className={`${styles.cta} inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand-pink px-7 py-3 font-semibold text-brand-ink transition-transform hover:scale-[1.03] hover:bg-brand-pink-2 active:scale-[0.98]`}
            >
              Volver al inicio <ArrowRight aria-hidden="true" className="size-5" />
            </Link>
            <Link
              href="/cronograma"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-white/25 px-7 py-3 font-semibold text-white transition-colors hover:border-brand-cyan hover:text-brand-cyan"
            >
              <CalendarDays aria-hidden="true" className="size-5" /> Ver cronograma
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
