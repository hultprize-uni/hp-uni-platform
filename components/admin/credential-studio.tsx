"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImageUp } from "lucide-react";
import { jpegPdf } from "@/lib/admin/jpeg-pdf";
import { CARD, CREDENTIAL_ROLES, drawCredential, type CredentialRole } from "./credential-canvas";
import { PageHeader } from "./page-header";
import { BUTTON, chipClass, FIELD, PAGE, SURFACE } from "./ui";
import motion from "./motion.module.css";

const MAX_BYTES = 10 * 1024 * 1024;
const RECOMMENDED_SIDE = 600;
/** Tamaño de impresión: 90 x 120 mm, en puntos. */
const PRINT = { pageWidth: 255.12, pageHeight: 340.16 };

type Photo = { image: HTMLImageElement; fileName: string; small: boolean };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "hult-prize";

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Generador de credenciales (ADM-06). Todo ocurre en el navegador: la foto no se envía a ningún servidor. */
export function CredentialStudio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<CredentialRole>("Participante");
  const [team, setTeam] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [assets, setAssets] = useState<{ logo: HTMLImageElement | null; font: string } | null>(null);

  useEffect(() => {
    let active = true;
    const font = getComputedStyle(document.body).fontFamily;
    Promise.all([
      loadImage("/logos/ef-hult-uni-degradado.png").catch(() => null),
      Promise.all([500, 700].map((weight) => document.fonts.load(`${weight} 48px ${font}`))).catch(() => null),
    ]).then(([logo]) => {
      if (active) setAssets({ logo, font });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !assets) return;
    drawCredential(context, { name, role, team, photo: photo?.image ?? null, ...assets });
  }, [name, role, team, photo, assets]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("La foto debe ser un archivo JPG o PNG.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("La foto pesa más de 10 MB. Usa una versión más ligera.");
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      setPhoto({ image, fileName: file.name, small: Math.min(image.naturalWidth, image.naturalHeight) < RECOMMENDED_SIDE });
    } catch {
      setError("No pudimos leer la foto. Prueba con otro archivo.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function downloadPng() {
    canvasRef.current?.toBlob((blob) => {
      if (blob) download(blob, `credencial-${slug(name)}.png`);
    }, "image/png");
  }

  function downloadPdf() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const encoded = canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
    const jpeg = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    const pdf = jpegPdf(jpeg, { ...CARD, ...PRINT });
    download(new Blob([pdf], { type: "application/pdf" }), `credencial-${slug(name)}.pdf`);
  }

  const ready = name.trim().length > 0 && assets !== null;

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader title="Crea tu credencial" description="Sube una foto, completa los datos y descarga la credencial lista para imprimir o compartir." />

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
          <div>
            <label
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void choose(event.dataTransfer.files[0]);
              }}
              className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-dashed px-4 py-6 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brand-pink-3 ${
                dragging ? "border-brand-pink bg-brand-pink/10" : "border-white/25 hover:border-white/45 hover:bg-white/[0.02]"
              }`}
            >
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(event) => {
                  void choose(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <ImageUp aria-hidden="true" className="size-7 text-brand-pink-3" />
              <span className="max-w-full truncate text-sm font-semibold">{photo ? `${photo.fileName} cargada` : "Sube la foto"}</span>
              <span className="text-pretty text-sm text-white/60">
                {photo ? "Arrastra otra foto o haz clic para reemplazarla." : "Arrástrala aquí o haz clic para elegirla."} JPG o PNG,
                mínimo 600 x 600 px.
              </span>
            </label>
            <p role="status" className={error || photo?.small ? `mt-2 text-sm ${error ? "text-[#ff9aa0]" : "text-brand-yellow"}` : "sr-only"}>
              {error || (photo?.small ? "La foto es pequeña y puede verse borrosa al imprimirla." : "")}
            </p>
          </div>

          <div>
            <label htmlFor="credential-name" className="mb-2 block text-sm font-medium">
              Nombre en la credencial
            </label>
            <input
              id="credential-name"
              name="credentialName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              autoComplete="off"
              placeholder="Nombre y apellido"
              className={FIELD}
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Rol</legend>
            <div className="flex flex-wrap gap-2">
              {CREDENTIAL_ROLES.map((item) => (
                <label key={item} className={`${chipClass(role === item)} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-brand-pink-3`}>
                  <input type="radio" name="role" value={item} checked={role === item} onChange={() => setRole(item)} className="sr-only" />
                  {item}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="credential-team" className="mb-2 block text-sm font-medium">
              Equipo o área <span className="font-normal text-white/55">(opcional)</span>
            </label>
            <input
              id="credential-team"
              name="credentialTeam"
              value={team}
              onChange={(event) => setTeam(event.target.value)}
              maxLength={60}
              autoComplete="off"
              placeholder="Agua Viva"
              className={FIELD}
            />
          </div>

          <div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={downloadPng} disabled={!ready} className={BUTTON.primary}>
                Descargar PNG
                <Download aria-hidden="true" />
              </button>
              <button type="button" onClick={downloadPdf} disabled={!ready} className={BUTTON.secondary}>
                Descargar PDF
                <Download aria-hidden="true" />
              </button>
            </div>
            {!name.trim() && <p className="mt-2 text-sm text-white/55">Escribe el nombre para habilitar la descarga.</p>}
          </div>
        </form>

        <section aria-labelledby="preview-title" className="lg:sticky lg:top-8 lg:self-start">
          <h2 id="preview-title" className="mb-2 text-center text-sm text-white/65">
            Vista previa
          </h2>
          <div className={`${SURFACE} mx-auto max-w-xs overflow-hidden`}>
            <canvas
              ref={canvasRef}
              width={CARD.width}
              height={CARD.height}
              role="img"
              aria-label={`Credencial de ${name.trim() || "nombre pendiente"}, rol ${role}${team.trim() ? `, ${team.trim()}` : ""}`}
              className="block h-auto w-full"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
