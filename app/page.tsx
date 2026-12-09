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
import { CompetitionOverview } from '@/components/competition-overview'
import { getBootcampProgram } from '@/lib/cms/bootcamp'
import { getBootcampDetails, getHeroImages, getHomeContent, getLandingEditorial, listAdditionalTimelineEvents, listPartners, listPastWinners, type TimelineEventView } from '@/lib/queries/public'
import { WINNERS_EDITION } from '@/lib/site-config'
import { getRegistrationHref } from '@/lib/public-content'

export default async function Page() {
  await connection()
  const [home, { details }, { images }, { content }, partners, winners] = await Promise.all([
    getHomeContent(),
    getBootcampDetails(),
    getHeroImages(),
    getLandingEditorial(),
    listPartners(),
    listPastWinners(WINNERS_EDITION),
  ])
  const program = getBootcampProgram(details)
  const events = await listAdditionalTimelineEvents(program.sessions)
  const bootcamp: TimelineEventView[] = program.start ? [{
    id: 'programa-bootcamp',
    title: 'Bootcamp de emprendimiento',
    description: 'Sesiones para desarrollar tu propuesta y preparar el pitch.',
    date: program.start,
    endDate: program.end,
    isBootcamp: true,
    order: 0,
  }] : []
  const registrationHref = getRegistrationHref(home)

  return (
    <div className="min-h-screen scroll-smooth bg-brand-ink">
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <CreativeMotion />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1}>
        <HeroSection content={home} registrationHref={registrationHref} slides={images.slice(0, -1)} background={images[images.length - 1].src} />
        <WelcomeSection heading={content.home.scenesHeading} scenes={content.scenes} />
        <AboutSection heading={home?.aboutHeading} description={home?.aboutText} scheduleLabel={home?.aboutCtaLabel} photo={content.aboutPhoto[0]} steps={content.aboutSteps} />
        <CompetitionOverview global={content.global} campus={content.campus} stages={content.stages} history={content.history} />
        <GallerySection heading={content.home.galleryHeading} description={content.home.galleryIntro} photos={content.gallery} />
        <WinnersSection winners={winners} />
        <StagesSection events={[...bootcamp, ...events]} />
        <RequirementsSection
          registrationHref={registrationHref}
          content={content.home}
          requirements={content.requirements}
          projectExample={winners.find(winner => winner.teamName.trim().toLowerCase() === 'neoprint')}
        />
        <MatchmakingSection copy={content.matchmaking[0]} buttonLabel={content.home.matchmakingCta} />
        <TeamSection />
        <FaqSection heading={content.home.faqHeading} items={content.faq} />
        <PartnersSection partners={partners} />
      </main>
      <SiteFooter registrationHref={registrationHref} heading={home?.footerHeading} registrationLabel={home?.footerCtaLabel} />
    </div>
  )
}
