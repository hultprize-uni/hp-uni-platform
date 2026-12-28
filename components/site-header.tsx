'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet'
import { DEFAULT_HOME_TEXT, REGISTRATION_URL } from '@/lib/public-content'
import { NAV_LINKS } from '@/lib/site-config'

/** `showCta` se desactiva en la página de inscripción, donde el botón apuntaría a la página actual. */
export function SiteHeader({ showCta = true, registrationHref = REGISTRATION_URL, registrationLabel }: {
  showCta?: boolean
  registrationHref?: string | null
  registrationLabel?: string
}) {
  const pathname = usePathname()
  const ctaHref = showCta ? registrationHref : null

  return (
    <header className="fixed top-0 left-0 z-50 w-full border-b border-white/10 bg-[#191919]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link href="/#inicio" aria-label="Hult Prize at UNI 2027 — Inicio" className="flex shrink-0 items-center gap-3">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt="Hult Prize at UNI 2027"
            width={381}
            height={258}
            priority
            className="h-14 w-auto object-contain"
          /><span aria-hidden="true" className="border-l border-white/20 pl-3 text-sm font-semibold leading-tight text-white max-[389px]:hidden">Hult Prize<span className="mt-1 block text-xs font-medium tracking-widest text-brand-pink-3">AT UNI</span></span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={pathname === link.href ? 'page' : undefined}
                  className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-white/75 transition-colors hover:text-white aria-[current=page]:text-brand-pink-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink"
                >
                  {link.label}
                </a>
              </li>
            ))}
            {ctaHref && <li><Button render={<Link href={ctaHref} />} nativeButton={false} className="ml-3 min-h-12 min-w-40 bg-brand-pink px-7 text-base font-semibold text-brand-ink hover:bg-brand-pink-2">{registrationLabel ?? DEFAULT_HOME_TEXT.headerCtaLabel}</Button></li>}
          </ul>
        </nav>

        {/* Mobile */}
        <div className="flex items-center gap-2 xl:hidden">
          {ctaHref && <Button render={<Link href={ctaHref} />} nativeButton={false} className="min-h-11 bg-brand-pink px-4 text-sm font-semibold text-brand-ink hover:bg-brand-pink-2">{registrationLabel ?? DEFAULT_HOME_TEXT.headerCtaLabel}</Button>}
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-white hover:bg-white/10"
                  aria-label="Abrir menú"
                />
              }
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-full max-w-xs border-white/10 bg-brand-ink text-white"
            >
              <SheetHeader>
                <SheetTitle className="text-left text-white">
                  <Image
                    src="/logos/ef-hult-uni-degradado.png"
                    alt="Hult Prize at UNI 2027"
                    width={381}
                    height={258}
                    className="h-14 w-auto object-contain"
                    loading="lazy"
                  />
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Navegación móvil" className="mt-2 px-4">
                <ul className="flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <li key={link.href}>
                      <SheetClose
                        nativeButton={false}
                        render={
                          <a
                            href={link.href}
                            aria-current={pathname === link.href ? 'page' : undefined}
                            className="block rounded-lg px-3 py-3 text-base font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white aria-[current=page]:text-brand-pink-3"
                          />
                        }
                      >
                        {link.label}
                      </SheetClose>
                    </li>
                  ))}
                </ul>
              </nav>
              {ctaHref && <div className="mt-auto flex flex-col gap-3 p-4">
                <Button
                  render={
                    <SheetClose
                      nativeButton={false}
                      render={<Link href={ctaHref} />}
                    />
                  }
                  nativeButton={false}
                  className="min-h-16 w-full bg-brand-pink text-lg font-semibold text-brand-ink hover:bg-brand-pink-2"
                >
                  {registrationLabel ?? DEFAULT_HOME_TEXT.footerCtaLabel}
                </Button>
              </div>}
            </SheetContent>
          </Sheet>
        </div>
      </div>

    </header>
  )
}
