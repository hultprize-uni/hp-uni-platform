import { formatProgramDate } from '@/lib/competition-program'

export function ProgramRows({ items, speakers, headingLevel = 3 }: {
  items: readonly { date: string; title: string; label: string; description?: string }[]
  speakers?: readonly string[]
  headingLevel?: 3 | 4
}) {
  const Heading = headingLevel === 4 ? 'h4' : 'h3'

  return (
    <ol className="border-y border-white/20">
      {items.map((item, index) => (
        <li key={`${item.label}:${item.title}`} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-white/15 py-5 first:border-t-0 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-8">
          <time dateTime={item.date} className="pt-0.5 font-semibold text-brand-pink-3">
            {formatProgramDate(item.date)}
          </time>
          <div className="min-w-0">
            <p className="text-sm text-brand-cyan">{item.label}</p>
            <Heading className="mt-1 text-lg font-semibold leading-snug text-white sm:text-xl">{item.title}</Heading>
            {item.description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">{item.description}</p>
            )}
            {speakers && (
              <p className="mt-3 break-words text-sm text-white/70">
                <span className="font-semibold text-white">Ponentes</span> · {speakers[index] || 'Por confirmar'}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
