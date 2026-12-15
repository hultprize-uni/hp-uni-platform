import Link from 'next/link'

const sections = [
  { href: '/cronograma', label: 'Cronograma' },
  { href: '/bootcamp', label: 'Bootcamp' },
] as const

export function ProgramNavigation({ current }: { current: (typeof sections)[number]['href'] }) {
  return (
    <>
      <Link href="/#inicio" className="inline-flex min-h-11 items-center text-sm text-white/70 hover:text-white">
        ← Volver al inicio
      </Link>
      <nav aria-label="Programa del concurso" className="mt-4 flex gap-5 border-b border-white/20">
        {sections.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === href ? 'page' : undefined}
            className="inline-flex min-h-12 items-center border-b-2 border-transparent px-1 text-sm font-semibold text-white/75 hover:text-white aria-[current=page]:border-brand-pink aria-[current=page]:text-white"
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  )
}
