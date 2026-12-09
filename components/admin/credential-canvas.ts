// Dibujo de la credencial. El mismo lienzo sirve de vista previa y de archivo descargable.

export const CARD = { width: 1080, height: 1440 };

export const CREDENTIAL_ROLES = ["Participante", "Mentor", "Jurado", "Directiva"] as const;
export type CredentialRole = (typeof CREDENTIAL_ROLES)[number];

export type CredentialData = {
  name: string;
  role: CredentialRole;
  team: string;
  photo: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  /** Familia tipográfica de la página, ya cargada. */
  font: string;
};

/** Parte un texto en como máximo dos líneas que quepan en el ancho; la segunda se recorta con puntos. */
function lines(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const result: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= maxWidth || !line) line = next;
    else {
      result.push(line);
      line = word;
    }
  }
  if (line) result.push(line);
  const shown = result.slice(0, 2);
  if (result.length > 2) shown[1] = `${shown[1]}…`;
  return shown;
}

function fit(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export function drawCredential(context: CanvasRenderingContext2D, data: CredentialData) {
  const { width, height } = CARD;
  const center = width / 2;

  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#12b1e7");
  background.addColorStop(0.46, "#8a2899");
  background.addColorStop(1, "#ea4899");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  // La cuadrícula de la marca, apenas visible, con unas celdas encendidas al pie.
  const cell = 90;
  context.strokeStyle = "rgba(255, 255, 255, 0.1)";
  context.lineWidth = 2;
  for (let x = cell; x < width; x += cell) context.strokeRect(x, -2, 0, height + 4);
  for (let y = cell; y < height; y += cell) context.strokeRect(-2, y, width + 4, 0);
  for (const [column, row, alpha] of [[0, 15, 0.22], [1, 15, 0.1], [0, 14, 0.08], [11, 15, 0.16], [11, 0, 0.14], [10, 0, 0.07]]) {
    context.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    context.fillRect(column * cell, row * cell, cell, cell);
  }

  context.textBaseline = "middle";
  context.textAlign = "left";
  context.fillStyle = "#ffffff";
  context.font = `700 46px ${data.font}`;
  const title = "Hult Prize at UNI 2027";
  const logoHeight = 104;
  const logoWidth = data.logo ? (data.logo.naturalWidth / data.logo.naturalHeight) * logoHeight : 0;
  const gap = data.logo ? 28 : 0;
  const start = center - (logoWidth + gap + context.measureText(title).width) / 2;
  if (data.logo) context.drawImage(data.logo, start, 100, logoWidth, logoHeight);
  context.fillText(title, start + logoWidth + gap, 154);

  const radius = 270;
  const photoY = 560;
  context.save();
  context.beginPath();
  context.arc(center, photoY, radius, 0, Math.PI * 2);
  context.clip();
  if (data.photo) {
    const size = radius * 2;
    const scale = Math.max(size / data.photo.naturalWidth, size / data.photo.naturalHeight);
    const w = data.photo.naturalWidth * scale;
    const h = data.photo.naturalHeight * scale;
    context.drawImage(data.photo, center - w / 2, photoY - radius - (h - size) * 0.35, w, h);
  } else {
    context.fillStyle = "rgba(25, 25, 25, 0.35)";
    context.fillRect(center - radius, photoY - radius, radius * 2, radius * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.55)";
    context.beginPath();
    context.arc(center, photoY - 55, 95, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(center, photoY + 230, 190, 150, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  context.beginPath();
  context.arc(center, photoY, radius, 0, Math.PI * 2);
  context.strokeStyle = "#ffffff";
  context.lineWidth = 16;
  context.stroke();

  context.textAlign = "center";
  context.fillStyle = "#ffffff";
  context.font = `700 76px ${data.font}`;
  const name = lines(context, data.name.trim() || "Nombre y apellido", width - 160);
  const nameTop = name.length === 1 ? 985 : 945;
  name.forEach((line, index) => context.fillText(fit(context, line, width - 120), center, nameTop + index * 86));

  context.font = `700 36px ${data.font}`;
  const role = data.role.toUpperCase();
  const pill = context.measureText(role).width + 96;
  context.fillStyle = "#191919";
  context.beginPath();
  context.roundRect(center - pill / 2, 1106, pill, 78, 39);
  context.fill();
  context.fillStyle = "#ffffff";
  context.fillText(role, center, 1147);

  const team = data.team.trim();
  if (team) {
    const label = data.role === "Participante" && !/^equipo\b/i.test(team) ? `Equipo ${team}` : team;
    context.font = `500 44px ${data.font}`;
    context.fillText(fit(context, label, width - 160), center, 1280);
  }
}
