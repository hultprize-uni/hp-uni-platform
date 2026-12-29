// Dibujo del mosaico de fotos del acceso de participantes. Todo se calcula sobre una cuadrícula de celdas, la misma
// de la portada: define el borde deshecho junto al formulario y el orden en que aparece cada foto.

const WAVE_MS = 900;
const JITTER_MS = 380;
const CELL_MS = 520;
export const TRANSITION_TOTAL_MS = WAVE_MS + JITTER_MS + CELL_MS;

const PINK = "234, 72, 153";
const CYAN = "18, 177, 231";

type Photo = { image: HTMLImageElement; focus: number };

type Scene = {
  width: number;
  height: number;
  /** En pantallas anchas el borde queda junto al formulario; en las angostas, abajo. */
  wide: boolean;
  /** El formulario está a la derecha, así que el borde y el tinte pasan a ese lado. Solo en pantallas anchas. */
  mirrored: boolean;
  current: Photo;
  previous: Photo | null;
  /** Milisegundos desde el inicio de la transición. */
  since: number;
  /** Tiempo que lleva visible la foto, para el acercamiento lento. */
  drift: number;
  clock: number;
  pointer: { x: number; y: number };
};

/** Valor pseudoaleatorio estable por celda, entre 0 y 1. */
function noise(x: number, y: number): number {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - value) ** 3;

/** Posición y escala de una foto que cubre todo el lienzo conservando su proporción. */
function cover({ image, focus }: Photo, width: number, height: number, zoom: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  const x = Math.min(0, Math.max(width - w, width / 2 - w * focus));
  return { x, y: (height - h) * 0.35, w, h, scale };
}

export function drawMosaic(context: CanvasRenderingContext2D, scene: Scene) {
  const { width, height, wide, mirrored, current, previous, since, drift, clock, pointer } = scene;
  const cell = wide ? 48 : 32;
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const flip = wide && mirrored;
  // La cuadrícula se alinea con el borde que toca el formulario.
  const left = flip ? width - columns * cell : 0;
  const place = cover(current, width, height, 1.03 + Math.min(drift / 8000, 1) * 0.06);
  const transitioning = since < TRANSITION_TOTAL_MS;

  context.clearRect(0, 0, width, height);

  if (!transitioning) {
    context.drawImage(current.image, place.x, place.y, place.w, place.h);
  } else {
    if (previous) {
      const old = cover(previous, width, height, 1.09);
      context.drawImage(previous.image, old.x, old.y, old.w, old.h);
    }
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        // La ola nace en el borde que toca el formulario.
        const position = !wide ? 1 - row / rows : flip ? 1 - column / columns : column / columns;
        const progress = clamp((since - position * WAVE_MS - noise(column, row) * JITTER_MS) / CELL_MS);
        if (progress === 0) continue;
        const eased = easeOut(progress);
        const size = cell * (0.35 + 0.65 * eased);
        const x = left + column * cell + (cell - size) / 2;
        const y = row * cell + (cell - size) / 2;
        context.globalAlpha = eased;
        context.drawImage(
          current.image,
          (x - place.x) / place.scale,
          (y - place.y) / place.scale,
          size / place.scale,
          size / place.scale,
          x,
          y,
          size + 0.5,
          size + 0.5,
        );
        context.globalAlpha = 1;
        context.fillStyle = `rgba(${PINK}, ${Math.sin(Math.PI * progress) * 0.4})`;
        context.fillRect(x, y, size, size);
      }
    }
  }

  // Tinte morado hacia el formulario y sombra inferior para que el texto se lea.
  const tint = wide
    ? context.createLinearGradient(flip ? width : 0, 0, width * 0.5, 0)
    : context.createLinearGradient(0, height, 0, height * 0.4);
  tint.addColorStop(0, "rgba(88, 32, 130, 0.72)");
  tint.addColorStop(1, "rgba(88, 32, 130, 0)");
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = tint;
  context.fillRect(0, 0, width, height);
  const shade = context.createLinearGradient(0, height * 0.35, 0, height);
  shade.addColorStop(0, "rgba(12, 8, 22, 0)");
  shade.addColorStop(1, "rgba(12, 8, 22, 0.88)");
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);

  // Borde deshecho: cada fila (o columna) avanza una cantidad distinta de celdas.
  const lines = wide ? rows : columns;
  const edge: { x: number; y: number; depth: number; offset: number; along: number }[] = [];
  context.globalCompositeOperation = "destination-out";
  for (let along = 0; along < lines; along++) {
    const coast = (wide ? 2.1 : 1.6) + Math.sin(along * 0.72) * 0.85 + (noise(along, 7) - 0.5) * 1.5;
    for (let depth = 0; depth < 7; depth++) {
      const x = !wide ? along * cell : flip ? width - (depth + 1) * cell : depth * cell;
      const y = wide ? along * cell : height - (depth + 1) * cell;
      const offset = depth - coast;
      edge.push({ x, y, depth, offset, along });
      let alpha = offset >= 1 ? 1 : offset >= 0 ? 0.7 : offset >= -1 ? 0.3 : noise(depth, along) > 0.8 ? 0.18 : 0;
      if (alpha > 0 && alpha < 1) alpha += Math.sin(clock / 900 + noise(along, depth) * 6.28) * 0.1;
      if (alpha >= 1) continue;
      context.fillStyle = `rgba(0, 0, 0, ${clamp(1 - alpha)})`;
      context.fillRect(x, y, cell, cell);
    }
  }
  context.globalCompositeOperation = "source-over";

  context.lineWidth = 1;
  for (const { x, y, depth, offset, along } of edge) {
    context.strokeStyle = `rgba(255, 255, 255, ${Math.sin((Math.PI * (depth + 0.35)) / 7) * 0.16})`;
    context.strokeRect(x + 0.5, y + 0.5, cell, cell);
    // Unas pocas celdas de color sobre el borde, que laten despacio.
    const pick = noise(along * 3.1, depth * 5.7);
    if (offset > -1.6 && offset < 0.6 && pick > 0.84) {
      const pulse = 0.55 + Math.sin(clock / 700 + pick * 40) * 0.35;
      context.fillStyle = `rgba(${pick > 0.945 ? CYAN : PINK}, ${pulse})`;
      context.fillRect(x + 1, y + 1, cell - 1, cell - 1);
    }
  }

  // La cuadrícula se ilumina alrededor del cursor.
  const reach = 150;
  if (pointer.x > -reach && pointer.x < width + reach && pointer.y > -reach && pointer.y < height + reach) {
    for (let row = Math.floor((pointer.y - reach) / cell); row <= (pointer.y + reach) / cell; row++) {
      for (let column = Math.floor((pointer.x - left - reach) / cell); column <= (pointer.x - left + reach) / cell; column++) {
        const distance = Math.hypot(left + (column + 0.5) * cell - pointer.x, (row + 0.5) * cell - pointer.y);
        if (distance >= reach) continue;
        context.strokeStyle = `rgba(255, 255, 255, ${(1 - distance / reach) * 0.45})`;
        context.strokeRect(left + column * cell + 0.5, row * cell + 0.5, cell, cell);
      }
    }
  }
}
