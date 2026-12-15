import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { SectionHeading } from '@/components/section-heading'
import type { LandingEditorial } from '@/lib/cms/landing-editorial'

export function FaqSection({ heading, items }: { heading: string; items: LandingEditorial['faq'] }) {
  return (
    <section id="faq" className="bg-brand-navy/25 py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-8">
        <SectionHeading
          align="center"
          eyebrow="Preguntas frecuentes"
          title={heading}
        />

        <Accordion multiple={false} className="mt-8 w-full">
          {items.map((item, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="border-white/10"
            >
              <AccordionTrigger className="py-5 text-left text-base font-semibold text-white hover:text-brand-pink-3 hover:no-underline aria-expanded:text-brand-pink-3">
                {item.title}
              </AccordionTrigger>
              <AccordionContent className="whitespace-pre-line text-sm leading-relaxed text-white/65">
                {item.description}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
