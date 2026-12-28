import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Botón de regreso de las páginas públicas y de acceso. */
export function BackLink({ href = '/', className, children = 'Volver al inicio' }: { href?: string; className?: string; children?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex min-h-11 w-fit shrink-0 items-center gap-2.5 rounded-md border border-white/20 bg-[#292540] py-2 pl-3 pr-4 text-sm font-medium text-white transition-colors hover:border-brand-pink hover:bg-[#332d50]',
        className,
      )}
    >
      <ArrowLeft aria-hidden="true" className="size-4 text-brand-pink-3 transition-transform group-hover:-translate-x-1 motion-reduce:transform-none" />
      {children}
    </Link>
  )
}
