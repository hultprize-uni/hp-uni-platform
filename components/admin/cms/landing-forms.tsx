import { updateHomeContentAction } from "@/lib/actions/admin/cms";
import { arrangeLandingCards, updateLandingEditorial } from "@/lib/actions/admin/landing-editorial";
import { EDITORIAL_CARDS, EDITORIAL_FIELDS, type EditorialField, type LandingEditorial } from "@/lib/cms/landing-editorial";
import { EditCard } from "./edit-card";
import { CmsField } from "./field";
import { CmsForm } from "./form";
import { CmsImageField } from "./image-field";
import { IMAGE_FRAMES, type ImageFrameName } from "./image-frames";
import { CmsPieces } from "./layout-parts";
import { AddPiece, ArrangeActions } from "./piece-actions";

type Editorial = { content: LandingEditorial; version: string };
type TextGroup = keyof typeof EDITORIAL_FIELDS;
type CardGroup = keyof typeof EDITORIAL_CARDS;
type Card = { title: string; description: string; src?: string; alt?: string };

const INPUT_TYPES = { email: "email", url: "url", whatsapp: "url", datetime: "datetime-local", year: "text" } as const;

/** Formulario parcial de los textos del Home: solo se guardan los campos incluidos. */
export function HomeForm({ version, children }: { version: string; children: React.ReactNode }) {
  return (
    <CmsForm action={updateHomeContentAction}>
      <input type="hidden" name="version" value={version} />
      {children}
    </CmsForm>
  );
}

/** Textos sueltos de una sección de la landing. */
export function EditorialForm<G extends TextGroup>({ group, fields, hints = {}, content, version }: Editorial & {
  group: G;
  fields: readonly (keyof (typeof EDITORIAL_FIELDS)[G] & string)[];
  hints?: Partial<Record<keyof (typeof EDITORIAL_FIELDS)[G] & string, string>>;
}) {
  const values = content[group] as Record<string, string>;
  const definitions = EDITORIAL_FIELDS[group] as Record<string, EditorialField>;
  return (
    <CmsForm action={updateLandingEditorial}>
      <input type="hidden" name="group" value={group} />
      <input type="hidden" name="version" value={version} />
      {fields.map((name) => {
        const { label, max, optional, kind } = definitions[name];
        return (
          <CmsField
            key={name}
            name={name}
            label={label}
            max={max}
            type={kind && INPUT_TYPES[kind]}
            optional={optional}
            hint={hints[name]}
            defaultValue={values[name]}
            rows={kind ? 1 : max > 300 ? 4 : max > 120 ? 2 : 1}
          />
        );
      })}
    </CmsForm>
  );
}

/** Los grupos con foto se llaman igual que su marco; los de solo texto no tienen uno. */
const photoFrame = (group: CardGroup): ImageFrameName | undefined => (group in IMAGE_FRAMES ? (group as ImageFrameName) : undefined);

function CardFields({ group, index, version, card, titleLabel, textLabel }: {
  group: CardGroup;
  index: number;
  version: string;
  card?: Card;
  titleLabel: string;
  textLabel: string;
}) {
  const frame = photoFrame(group);
  return (
    <>
      <input type="hidden" name="group" value={group} />
      <input type="hidden" name="index" value={index} />
      <input type="hidden" name="version" value={version} />
      {frame && <CmsImageField name="image" label="Foto" frame={frame} current={card?.src} required={!card} />}
      <CmsField name="title" label={titleLabel} max={120} defaultValue={card?.title} wide />
      <CmsField name="description" label={textLabel} max={1000} defaultValue={card?.description} rows={4} optional />
      {frame && (
        <CmsField name="alt" label="Descripción de la foto" max={180} defaultValue={card?.alt} wide hint="La leen en voz alta los lectores de pantalla. Cuenta qué se ve en la imagen." />
      )}
    </>
  );
}

/** Piezas repetidas de la landing (escenas, pasos, preguntas); se editan en un diálogo y, si la lista lo admite, se agregan, ordenan y eliminan. */
export function EditorialCards({ group, title, itemLabel, titleLabel = "Título", textLabel = "Descripción", content, version }: Editorial & {
  group: CardGroup;
  title: string;
  /** Nombre en singular, para los botones y el título del diálogo. */
  itemLabel: string;
  titleLabel?: string;
  textLabel?: string;
}) {
  const cards: Card[] = content[group];
  const { min, max } = EDITORIAL_CARDS[group];
  const resizable = max > min;
  const fields = { group, version, titleLabel, textLabel };
  return (
    <CmsPieces
      title={title}
      frame={photoFrame(group)}
      action={resizable && cards.length < max && (
        <AddPiece label={`Agregar ${itemLabel}`} title={`Agregar ${itemLabel}`} action={updateLandingEditorial}>
          <CardFields {...fields} index={cards.length} />
        </AddPiece>
      )}
    >
      {cards.map((card, index) => (
        <EditCard
          key={index}
          action={updateLandingEditorial}
          title={card.title}
          detail={card.description}
          image={card.src}
          frame={photoFrame(group)}
          dialogTitle={`Editar ${itemLabel}`}
          actions={resizable && (
            <ArrangeActions
              name={card.title}
              index={index}
              count={cards.length}
              min={min}
              action={arrangeLandingCards.bind(null, group, version)}
              deleteNote="Desaparece de la web. No se puede deshacer."
            />
          )}
        >
          <CardFields {...fields} index={index} card={card} />
        </EditCard>
      ))}
    </CmsPieces>
  );
}
