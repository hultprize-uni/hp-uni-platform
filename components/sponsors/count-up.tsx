'use client'

import { useEffect, useRef } from 'react'

const DURATION = 800

/**
 * Cifra que cuenta desde 0 al entrar en pantalla. El servidor entrega el valor final, que también se conserva
 * sin JavaScript, con movimiento reducido o si la cifra ya es visible al cargar.
 */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (element.getBoundingClientRect().top < window.innerHeight) return

    let frame = 0
    element.textContent = '0'
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / DURATION)
        element.textContent = String(Math.round(value * (1 - (1 - progress) ** 3)))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.6 })
    observer.observe(element)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      element.textContent = String(value)
    }
  }, [value])

  return (
    <>
      <span ref={ref} aria-hidden="true">{value}</span>
      <span className="sr-only">{value}</span>
    </>
  )
}
