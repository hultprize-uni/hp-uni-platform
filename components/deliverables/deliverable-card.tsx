"use client";

import * as React from "react";
import Image from "next/image";
import {
  FileText,
  Video,
  Upload,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  FileCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { pillClass } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { DeliverableView } from "@/lib/actions/deliverables";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

interface DeliverableCardProps {
  deliverable: DeliverableView;
  onUpload: (
    key: string,
    payload: { file?: File; videoUrl?: string }
  ) => Promise<{ success: boolean; message: string }>;
  isUploading: boolean;
  /** Posición del entregable (1, 2, 3) y foto decorativa de la cabecera. */
  position?: number;
  image?: string;
}

export function DeliverableCard({
  deliverable,
  onUpload,
  isUploading,
  position,
  image,
}: DeliverableCardProps) {
  const isVideo = deliverable.accepts.includes("LINK");
  const isUploaded = deliverable.status === "SUBIDO" || deliverable.status === "RECIBIDO";

  const [isReplacing, setIsReplacing] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [videoUrl, setVideoUrl] = React.useState(
    isVideo && deliverable.viewUrl ? deliverable.viewUrl : ""
  );
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const showUploadForm = !isUploaded || isReplacing;

  const acceptMimeOrExt = React.useMemo(() => {
    if (isVideo) return "";
    const list: string[] = [];
    if (deliverable.accepts.includes("PDF")) list.push(".pdf");
    if (deliverable.accepts.includes("DOCX")) list.push(".docx");
    return list.join(",");
  }, [deliverable.accepts, isVideo]);

  const handleFileChange = (file: File | undefined) => {
    setLocalError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setLocalError("El archivo supera el límite máximo permitido de 10 MB.");
      setSelectedFile(null);
      return;
    }

    const extension = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
    const allowed = acceptMimeOrExt.split(",");
    if (!allowed.includes(extension)) {
      setLocalError(`Formato no permitido. Solo se acepta ${deliverable.accepts.join(" o ")}.`);
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (isVideo) {
      const trimmed = videoUrl.trim();
      if (!trimmed) {
        setLocalError("Ingresa un enlace de video.");
        return;
      }
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== "https:") {
          setLocalError("El enlace debe ser seguro (https://).");
          return;
        }
        const allowedHosts = [
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "youtu.be",
          "vimeo.com",
          "www.vimeo.com",
          "drive.google.com",
        ];
        if (!allowedHosts.includes(parsed.hostname.toLowerCase())) {
          setLocalError("El enlace debe ser de YouTube, Vimeo o Google Drive.");
          return;
        }
      } catch {
        setLocalError("Ingresa una URL válida.");
        return;
      }

      const res = await onUpload(deliverable.key, { videoUrl: trimmed });
      if (!res.success) {
        setLocalError(res.message);
      } else {
        setIsReplacing(false);
      }
    } else {
      if (!selectedFile) {
        setLocalError("Selecciona un archivo antes de enviar.");
        return;
      }

      const res = await onUpload(deliverable.key, { file: selectedFile });
      if (!res.success) {
        setLocalError(res.message);
      } else {
        setSelectedFile(null);
        setIsReplacing(false);
      }
    }
  };

  return (
    <Card className="group/card flex flex-col gap-0 overflow-hidden rounded border border-white/10 bg-(--hp-panel) py-0 shadow-none ring-0 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-white/25 motion-reduce:transition-none">
      <div className="relative h-36 overflow-hidden bg-brand-navy/40">
        {image && (
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 24rem, (min-width: 768px) 50vw, 100vw"
            className="object-cover opacity-80 transition-transform duration-500 group-hover/card:scale-105 motion-reduce:transition-none"
          />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-(--hp-panel) via-(--hp-panel)/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-5 pb-3">
          <span className="text-xs font-medium text-brand-pink-3">
            {position ? `Entregable ${position}` : "Entregable"}
          </span>
          <StatusBadge status={deliverable.status} />
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded bg-white/[0.06] text-brand-pink-3">
            {isVideo ? <Video className="size-[1.15rem]" /> : <FileText className="size-[1.15rem]" />}
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold leading-snug">{deliverable.title}</h3>
            <p className="mt-1 text-xs text-white/60">
              Acepta: <span className="font-medium text-white/85">{deliverable.accepts.join(", ")}</span>
              {!isVideo && " (máx. 10 MB)"}
            </p>
          </div>
        </div>
      </div>

      <CardContent className="space-y-4 px-5 pb-5 pt-4">
        {deliverable.grade !== null && (
          <p className="flex items-baseline justify-between gap-3 rounded border border-white/10 bg-black/25 px-4 py-3 text-sm">
            <span className="text-white/65">Nota de la directiva</span>
            <span className="text-xl font-semibold tabular-nums">
              {deliverable.grade.toLocaleString("es-PE")} <span className="text-sm font-normal text-white/55">/ 20</span>
            </span>
          </p>
        )}

        {/* Información del archivo/enlace subido si existe */}
        {isUploaded && (
          <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileCheck className="size-4 shrink-0 text-primary" />
                <span className="truncate font-medium">
                  {isVideo ? "Enlace registrado" : `Archivo ${deliverable.fileType ?? "subido"}`}
                </span>
              </div>
              {deliverable.viewUrl && (
                <a
                  href={deliverable.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <span>{isVideo ? "Abrir video" : "Ver archivo"}</span>
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            {deliverable.uploadedAt && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Última actualización:{" "}
                {new Date(deliverable.uploadedAt).toLocaleString("es-PE", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            )}
          </div>
        )}

        {/* Alerta si el plazo ha concluido */}
        {!deliverable.canReplace && (
          <Alert variant="default" className="border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
            <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-xs">
              El plazo para subir o modificar este entregable ha finalizado.
            </AlertDescription>
          </Alert>
        )}

        {/* Botón para alternar formulario de reemplazo si ya está subido */}
        {isUploaded && deliverable.canReplace && !showUploadForm && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 w-full gap-2 border-dashed sm:h-7"
            onClick={() => setIsReplacing(true)}
            disabled={isUploading}
          >
            <RefreshCw className="size-3.5" />
            <span>Reemplazar entrega</span>
          </Button>
        )}

        {/* Formulario de Carga / Reemplazo */}
        {deliverable.canReplace && showUploadForm && (
          <form onSubmit={handleSubmit} className="space-y-3 pt-1">
            {isVideo ? (
              <div className="space-y-1.5">
                <Label htmlFor={`video-${deliverable.key}`} className="text-xs">
                  Enlace del video pitch (YouTube, Vimeo, Drive)
                </Label>
                <Input
                  id={`video-${deliverable.key}`}
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  disabled={isUploading}
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={acceptMimeOrExt}
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  disabled={isUploading}
                />
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    handleFileChange(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
                    isDragOver
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-muted/50"
                  }`}
                >
                  <Upload className="mb-1.5 size-5 text-muted-foreground" />
                  <p className="text-xs font-medium">
                    {selectedFile ? (
                      <span className="text-primary font-semibold truncate max-w-[200px] inline-block align-middle">
                        {selectedFile.name}
                      </span>
                    ) : (
                      "Haz clic o arrastra tu archivo aquí"
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {selectedFile
                      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                      : `${deliverable.accepts.join(", ")} hasta 10 MB`}
                  </p>
                </div>
              </div>
            )}

            {localError && (
              <p className="text-xs font-medium text-destructive">{localError}</p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <Button
                type="submit"
                size="sm"
                className="h-11 flex-1 gap-1.5 sm:h-7"
                disabled={isUploading || (!isVideo && !selectedFile)}
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="size-3.5 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Upload className="size-3.5" />
                    <span>{isUploaded ? "Confirmar reemplazo" : "Subir entregable"}</span>
                  </>
                )}
              </Button>

              {isUploaded && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-11 sm:h-7"
                  onClick={() => {
                    setIsReplacing(false);
                    setSelectedFile(null);
                    setLocalError(null);
                  }}
                  disabled={isUploading}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: DeliverableView["status"] }) {
  if (status === "RECIBIDO") {
    return (
      <span className={pillClass("success")}>
        <CheckCircle2 className="size-3" />
        Recibido
      </span>
    );
  }

  if (status === "SUBIDO") {
    return (
      <span className={pillClass("info")}>
        <Clock className="size-3" />
        Subido
      </span>
    );
  }

  return (
    <span className={pillClass("warning")}>
      <AlertCircle className="size-3" />
      Pendiente
    </span>
  );
}
