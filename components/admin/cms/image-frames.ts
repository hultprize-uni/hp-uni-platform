export type ImageFrame = {
  /** Medida recomendada en píxeles; su proporción es la que usa la web en pantallas anchas. */
  width: number;
  height: number;
  /** Punto que conserva el recorte, en porcentaje; por defecto, el centro. */
  focus?: readonly [x: number, y: number];
  round?: boolean;
  /** El recorte cambia tanto entre pantallas o posiciones que no hay una zona visible única. */
  variable?: boolean;
  note?: string;
};

const PHONE_NOTE = "En el celular se recorta más a los lados: deja lo importante al centro.";

/**
 * Forma con la que la web muestra cada foto. Debe coincidir con la proporción y el object-position del componente
 * público correspondiente, porque de aquí salen la vista previa y la medida recomendada.
 */
export const IMAGE_FRAMES = {
  person: { width: 600, height: 600, round: true, note: "Se muestra en un círculo: deja el rostro al centro." },
  carousel: { width: 1200, height: 900 },
  background: { width: 1920, height: 1080, variable: true, note: "Cubre toda la portada y se recorta según la pantalla: deja lo importante al centro." },
  scenes: { width: 1200, height: 675, focus: [50, 38], note: PHONE_NOTE },
  gallery: { width: 1500, height: 1000, variable: true, note: "Se recorta según su lugar en la galería: deja lo importante al centro." },
  aboutPhoto: { width: 1200, height: 900 },
  requirements: { width: 1200, height: 600, note: PHONE_NOTE },
  matchmaking: { width: 1200, height: 900 },
  bootcampMilestone: { width: 1200, height: 750 },
  milestone: { width: 1200, height: 750 },
  winner: { width: 1200, height: 900 },
  speaker: { width: 900, height: 1000, focus: [50, 25], note: "En el celular se recorta arriba y abajo: deja el rostro en la mitad superior." },
} as const satisfies Record<string, ImageFrame>;

export type ImageFrameName = keyof typeof IMAGE_FRAMES;

export const getImageFrame = (name: ImageFrameName): ImageFrame => IMAGE_FRAMES[name];

/** Zona visible de una imagen al cubrir el marco (object-fit: cover), en porcentajes de la imagen. */
export function visibleArea(image: { width: number; height: number }, { width, height, focus = [50, 50] }: ImageFrame) {
  const ratio = image.width / image.height / (width / height);
  const w = Math.min(1, 1 / ratio) * 100;
  const h = Math.min(1, ratio) * 100;
  return { left: ((100 - w) * focus[0]) / 100, top: ((100 - h) * focus[1]) / 100, width: w, height: h };
}
