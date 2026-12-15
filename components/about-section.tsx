import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { LandingEditorial } from '@/lib/cms/landing-editorial'
import { DEFAULT_HOME_TEXT } from '@/lib/public-content'
export function AboutSection({ heading, description, scheduleLabel, photo, steps }: {
  heading?: string
  description?: string
  scheduleLabel?: string
  photo: LandingEditorial['aboutPhoto'][number]
  steps: LandingEditorial['aboutSteps']
}) {
  return <section id="about" className="about-spotlight relative overflow-hidden py-12 sm:py-16"><div className="relative mx-auto grid max-w-7xl items-center gap-9 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14">
    <figure className="relative"><div aria-hidden="true" className="absolute -inset-2 rounded-lg border border-brand-pink/25 sm:-inset-3"/><div className="photo-reveal relative aspect-[4/3] overflow-hidden rounded-md border border-white/15"><Image src={photo.src} alt={photo.alt} unoptimized={!photo.src.startsWith('/')} fill sizes="(max-width: 1023px) 90vw, 50vw" className="object-cover"/><div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-transparent to-transparent"/><figcaption className="absolute inset-x-0 bottom-0 p-5 text-xl font-semibold text-white sm:p-7">{photo.title}{photo.description && <p className="mt-1 whitespace-pre-line text-sm font-normal text-white/85">{photo.description}</p>}</figcaption></div></figure>
    <div>
      <h2 className="text-center text-pretty text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
        {heading && heading !== DEFAULT_HOME_TEXT.aboutHeading ? heading : <>De una idea a <span className="text-brand-pink">algo real.</span></>}
      </h2>
      <p className="mt-4 whitespace-pre-line text-center leading-relaxed text-white/75">{description ?? DEFAULT_HOME_TEXT.aboutText}</p>
      <ol className="mt-6 space-y-2">{steps.map((step, index) => <li key={index} className="interactive-card relative rounded-md border border-transparent bg-white/[0.025] py-3 pl-8 pr-4"><span aria-hidden="true" className="absolute left-3 top-5 size-2 rounded-full bg-brand-pink"/><h3 className="font-semibold text-white">{step.title}</h3><p className="mt-1 whitespace-pre-line text-sm text-white/65">{step.description}</p></li>)}</ol>
      <div className="mt-5 text-center">
        <Link href="/cronograma" className="inline-flex min-h-12 items-center gap-3 rounded-md border border-brand-pink/35 px-5 text-sm font-semibold text-brand-pink-3 transition-colors hover:border-brand-pink hover:bg-brand-pink/10 hover:text-white">
          {scheduleLabel ?? DEFAULT_HOME_TEXT.aboutCtaLabel}<ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  </div></section>
}
