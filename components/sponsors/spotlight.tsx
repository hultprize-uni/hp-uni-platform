'use client'

import type { PointerEvent, ReactNode } from 'react'

/** Contenedor cuyo borde se ilumina bajo el cursor. Con pantalla táctil conserva el borde fijo. */
export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  function follow(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--x', `${event.clientX - box.left}px`)
    event.currentTarget.style.setProperty('--y', `${event.clientY - box.top}px`)
  }

  return <div onPointerMove={follow} className={`sponsor-spotlight ${className ?? ''}`}>{children}</div>
}
