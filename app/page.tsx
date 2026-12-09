import { connection } from 'next/server'
import { CreativeMotion } from '@/components/creative-motion'
import { SiteHeader } from '@/components/site-header'
import { HeroSection } from '@/components/hero-section'
import { AboutSection } from '@/components/about-section'
import { GallerySection } from '@/components/gallery-section'
import { WinnersSection } from '@/components/winners-section'
import { StagesSection } from '@/components/stages-section'
import { MatchmakingSection } from '@/components/matchmaking-section'
import { RequirementsSection } from '@/components/requirements-section'
import { FaqSection } from '@/components/faq-section'
import { SiteFooter } from '@/components/site-footer'
import { TeamSection } from '@/components/team-section'
import { PartnersSection } from '@/components/partners-section'
import { WelcomeSection } from '@/components/welcome-section'
import { BOOTCAMP_END, BOOTCAMP_START, FINAL_STAGES } from '@/lib/competition-program'
import { getHomeContent, listAdditionalTimelineEvents, listPartners, type TimelineEventView } from '@/lib/queries/public'
import { getRegistrationHref } from '@/lib/public-content'

const programHighlights: TimelineEventView[] = [
  {
    id: 'programa-bootcamp',
    title: 'Bootcamp de emprendimiento',
    description: 'Ocho webinars para desarrollar tu propuesta y preparar el pitch.',
    date: BOOTCAMP_START,
    endDate: BOOTCAMP_END,
    isBootcamp: true,
    order: 0,
  },
  ...FINAL_STAGES.map((stage, index) => ({
    id: `programa-${stage.date}`,
    title: stage.title,
    description: 'Fase final de Hult Prize at UNI.',
    date: stage.date,
    endDate: null,
    isBootcamp: false,
    order: index + 1,
  })),
]

export default async function Page() {
  await connection()
  const [home, events, partners] = await Promise.all([
    getHomeContent(),
    listAdditionalTimelineEvents(),
    listPartners(),
  ])
  const registrationHref = getRegistrationHref(home)

  return (
    <div className="min-h-screen scroll-smooth bg-brand-ink">
      <SiteHeader registrationHref={registrationHref} />
      <CreativeMotion />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1}>
        <HeroSection content={home} registrationHref={registrationHref} />
        <WelcomeSection registrationHref={registrationHref} />
        <AboutSection description={home?.aboutText} />
        <GallerySection />
        <WinnersSection />
        <StagesSection events={[...programHighlights, ...events]} />
        <RequirementsSection registrationHref={registrationHref} />
        <MatchmakingSection />
        <TeamSection />
        <FaqSection />
        <PartnersSection partners={partners} />
      </main>
      <SiteFooter registrationHref={registrationHref} />
    </div>
  )
}
