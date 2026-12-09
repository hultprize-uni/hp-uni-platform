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
import { getHomeContent, listPartners, listTimelineEvents } from '@/lib/queries/public'
import { getRegistrationHref } from '@/lib/public-content'

export default async function Page() {
  await connection()
  const [home, events, partners] = await Promise.all([
    getHomeContent(),
    listTimelineEvents(),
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
        <StagesSection events={events} />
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
