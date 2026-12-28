import type { Metadata } from 'next'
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
import { getBootcampMilestones, getBootcampProgram } from '@/lib/cms/bootcamp'
import { getBootcampDetails, getHeroImages, getHomeContent, getLandingEditorial, listAdditionalTimelineEvents, listOrganizers, listPartners, listPastWinners } from '@/lib/queries/public'
import { fromLimaInput } from '@/lib/cms/landing-editorial'
import { getRegistrationHref } from '@/lib/public-content'

export async function generateMetadata(): Promise<Metadata> {
  await connection()
  const { content: { site } } = await getLandingEditorial()
  return {
    title: site.seoTitle,
    description: site.seoDescription,
    openGraph: { title: site.seoTitle, description: site.seoDescription, type: 'website', url: '/', siteName: 'Hult Prize at UNI', locale: 'es_PE' },
  }
}

export default async function Page() {
  await connection()
  const [home, { details }, { images }, { content }, partners, allWinners, organizers] = await Promise.all([
    getHomeContent(),
    getBootcampDetails(),
    getHeroImages(),
    getLandingEditorial(),
    listPartners(),
    listPastWinners(),
    listOrganizers(),
  ])
  const winners = allWinners.filter(winner => String(winner.edition) === content.home.winnersEdition)
  const exampleTeam = content.home.goalsExampleTeam.toLowerCase()
  const program = getBootcampProgram(details)
  const events = await listAdditionalTimelineEvents(program.sessions)
  const registrationHref = getRegistrationHref(home)

  return (
    <div className="min-h-screen scroll-smooth bg-brand-ink">
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <CreativeMotion />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1}>
        <HeroSection content={home} registrationHref={registrationHref} slides={images.slice(0, -1)} background={images[images.length - 1].src} registrationCloseIso={fromLimaInput(content.site.registrationClose)} tagline={content.site.tagline} />
        <WelcomeSection heading={content.home.scenesHeading} scenes={content.scenes} />
        <AboutSection heading={home?.aboutHeading} description={home?.aboutText} scheduleLabel={home?.aboutCtaLabel} photo={content.aboutPhoto[0]} steps={content.aboutSteps} />
        <CompetitionOverview global={content.global} campus={content.campus} stages={content.stages} history={content.history} />
        <GallerySection heading={content.home.galleryHeading} description={content.home.galleryIntro} photos={content.gallery} />
        <WinnersSection winners={winners} edition={content.home.winnersEdition} heading={content.home.winnersHeading} description={content.home.winnersIntro} />
        <StagesSection
          events={[...getBootcampMilestones(program, content.bootcampMilestone[0]), ...events]}
          copy={{ heading: content.home.journeyHeading, scheduleCta: content.home.journeyScheduleCta, bootcampCta: content.home.journeyBootcampCta }}
        />
        <RequirementsSection
          registrationHref={registrationHref}
          content={content.home}
          requirements={content.requirements}
          projectExample={winners.find(winner => winner.teamName.trim().toLowerCase() === exampleTeam)}
        />
        <MatchmakingSection copy={content.matchmaking[0]} content={content.home} whatsappUrl={content.site.whatsappUrl} />
        <TeamSection organizers={organizers} content={content.home} email={content.site.contactEmail} />
        <FaqSection heading={content.home.faqHeading} items={content.faq} />
        <PartnersSection partners={partners} content={content.home} />
      </main>
      <SiteFooter registrationHref={registrationHref} heading={home?.footerHeading} registrationLabel={home?.footerCtaLabel} />
    </div>
  )
}
