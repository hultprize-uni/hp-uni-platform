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
import { FINAL_STAGES } from '@/lib/competition-program'
import { getBootcampProgram } from '@/lib/cms/bootcamp'
import { getBootcampDetails, getHeroImages, getHomeContent, listAdditionalTimelineEvents, listPartners, listPastWinners, type TimelineEventView } from '@/lib/queries/public'
import { WINNERS_EDITION } from '@/lib/site-config'
import { getRegistrationHref } from '@/lib/public-content'

const finalStages: TimelineEventView[] = FINAL_STAGES.map((stage, index) => ({
    id: `programa-${stage.date}`,
    title: stage.title,
    description: 'Fase final de Hult Prize at UNI.',
    date: stage.date,
    endDate: null,
    isBootcamp: false,
    order: index + 1,
}))

export default async function Page() {
  await connection()
  const [home, { details }, { images }, partners, winners] = await Promise.all([
    getHomeContent(),
    getBootcampDetails(),
    getHeroImages(),
    listPartners(),
    listPastWinners(WINNERS_EDITION),
  ])
  const program = getBootcampProgram(details)
  const events = await listAdditionalTimelineEvents(program.sessions)
  const bootcamp: TimelineEventView = {
    id: 'programa-bootcamp',
    title: 'Bootcamp de emprendimiento',
    description: 'Ocho webinars para desarrollar tu propuesta y preparar el pitch.',
    date: program.start,
    endDate: program.end,
    isBootcamp: true,
    order: 0,
  }
  const registrationHref = getRegistrationHref(home)

  return (
    <div className="min-h-screen scroll-smooth bg-brand-ink">
      <SiteHeader registrationHref={registrationHref} />
      <CreativeMotion />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1}>
        <HeroSection content={home} registrationHref={registrationHref} slides={images.slice(0, -1)} background={images[images.length - 1].src} />
        <WelcomeSection />
        <AboutSection description={home?.aboutText} />
        <GallerySection />
        <WinnersSection winners={winners} />
        <StagesSection events={[bootcamp, ...finalStages, ...events]} />
        <RequirementsSection
          registrationHref={registrationHref}
          projectExample={winners.find(winner => winner.teamName.trim().toLowerCase() === 'neoprint')}
        />
        <MatchmakingSection />
        <TeamSection />
        <FaqSection />
        <PartnersSection partners={partners} />
      </main>
      <SiteFooter registrationHref={registrationHref} />
    </div>
  )
}
