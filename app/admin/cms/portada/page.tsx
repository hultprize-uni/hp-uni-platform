import type { Metadata } from "next";
import { arrangeHeroImages, updateHeroImageAction } from "@/lib/actions/admin/hero-images";
import { requireRole } from "@/lib/auth/session";
import { MAX_HERO_SLIDES } from "@/lib/cms/hero-images";
import { homeValues } from "@/lib/cms/home-content";
import { getHeroImages, getHomeContentRecord, getLandingEditorial } from "@/lib/queries/public";
import { EditCard } from "@/components/admin/cms/edit-card";
import { CmsField, CmsSwitch } from "@/components/admin/cms/field";
import { CmsImageField } from "@/components/admin/cms/image-field";
import { IMAGE_FRAMES } from "@/components/admin/cms/image-frames";
import { EditorialForm, HomeForm } from "@/components/admin/cms/landing-forms";
import { CmsPage, CmsPanel, CmsPieces } from "@/components/admin/cms/layout-parts";
import { AddPiece, ArrangeActions } from "@/components/admin/cms/piece-actions";
import { LANDING_SECTIONS } from "@/components/admin/cms/sections";

export const metadata: Metadata = { title: "Portada" };

function SlideText({ caption, alt }: { caption?: string; alt?: string }) {
  return (
    <>
      <CmsField name="caption" label="Pie de foto" max={120} defaultValue={caption} wide optional />
      <CmsField
        name="alt"
        label="Descripción de la foto"
        max={180}
        defaultValue={alt}
        wide
        optional
        hint="La leen en voz alta los lectores de pantalla. Cuenta qué se ve en la imagen."
      />
    </>
  );
}

export default async function CmsHeroPage() {
  await requireRole("ADMIN");
  const [home, { images, version }, editorial] = await Promise.all([getHomeContentRecord(), getHeroImages(), getLandingEditorial()]);
  const values = homeValues(home.content);
  const background = images.length - 1;

  return (
    <CmsPage section={LANDING_SECTIONS.portada}>
      <CmsPanel title="Inscripciones">
        <HomeForm version={home.version}>
          <CmsSwitch
            name="registrationOpen"
            label="Mostrar los botones de inscripción"
            hint="Al desactivarlo, desaparecen de toda la web. La página /registro sigue disponible para quien tenga el enlace."
            defaultChecked={values.registrationOpen}
          />
          <CmsField
            name="ctaHref"
            label="Destino de los botones"
            max={500}
            defaultValue={values.ctaHref}
            wide
            hint="Una página del sitio, como /registro, o un enlace completo que empiece con https://"
          />
        </HomeForm>
        <div className="mt-6 border-t border-white/10 pt-5">
          <EditorialForm
            group="site"
            fields={["registrationClose"]}
            hints={{ registrationClose: "Activa la cuenta regresiva de la portada. Solo informa: para cerrar las inscripciones, usa el interruptor. Actualiza también la pregunta frecuente sobre la fecha límite." }}
            {...editorial}
          />
        </div>
      </CmsPanel>

      <CmsPanel title="Mensaje y botones">
        <HomeForm version={home.version}>
          <CmsField name="heroTitle" label="Título principal" max={120} defaultValue={values.heroTitle} wide />
          <CmsField name="heroSubtitle" label="Subtítulo" max={300} defaultValue={values.heroSubtitle} rows={2} />
          <CmsField name="ctaLabel" label="Botón principal" max={40} defaultValue={values.ctaLabel} />
          <CmsField name="matchmakingLabel" label="Botón de búsqueda de equipo" max={40} defaultValue={values.matchmakingLabel} />
          <CmsField name="headerCtaLabel" label="Botón de inscripción del menú" max={40} defaultValue={values.headerCtaLabel} />
        </HomeForm>
      </CmsPanel>

      <CmsPanel title="Fotos">
        <CmsPieces
          title="Carrusel y fondo"
          frame="carousel"
          action={background < MAX_HERO_SLIDES && (
            <AddPiece label="Agregar foto" title="Agregar una foto al carrusel" action={updateHeroImageAction}>
              <input type="hidden" name="index" value="new" />
              <input type="hidden" name="version" value={version} />
              <CmsImageField name="image" label="Foto" frame="carousel" required />
              <SlideText />
            </AddPiece>
          )}
        >
          {images.map((image, index) => {
            const isBackground = index === background;
            return (
              <EditCard
                key={index}
                action={updateHeroImageAction}
                eyebrow={isBackground ? "Fondo" : `Foto ${index + 1}`}
                detail={isBackground ? `Medida recomendada: ${IMAGE_FRAMES.background.width} × ${IMAGE_FRAMES.background.height} px` : undefined}
                title={isBackground ? "Fondo de la portada" : image.caption || "Sin pie de foto"}
                image={image.src}
                frame={isBackground ? "background" : "carousel"}
                dialogTitle={isBackground ? "Editar el fondo de la portada" : `Editar la foto ${index + 1} del carrusel`}
                actions={!isBackground && (
                  <ArrangeActions
                    name={`Foto ${index + 1}`}
                    index={index}
                    count={background}
                    min={1}
                    action={arrangeHeroImages.bind(null, version)}
                    deleteNote="Desaparece del carrusel de la portada. No se puede deshacer."
                  />
                )}
              >
                <input type="hidden" name="index" value={index} />
                <input type="hidden" name="version" value={version} />
                <CmsImageField name="image" label="Foto" frame={isBackground ? "background" : "carousel"} current={image.src} required={isBackground} />
                {isBackground ? (
                  <>
                    <input type="hidden" name="alt" value="" />
                    <input type="hidden" name="caption" value="" />
                  </>
                ) : (
                  <SlideText caption={image.caption} alt={image.alt} />
                )}
              </EditCard>
            );
          })}
        </CmsPieces>
        <div className="mt-6 border-t border-white/10 pt-5">
          <EditorialForm group="site" fields={["tagline"]} {...editorial} />
        </div>
      </CmsPanel>

      <CmsPanel title="Google y redes sociales" description="Título y descripción que se ven al buscar la web o compartir su enlace.">
        <EditorialForm group="site" fields={["seoTitle", "seoDescription"]} {...editorial} />
      </CmsPanel>
    </CmsPage>
  );
}
