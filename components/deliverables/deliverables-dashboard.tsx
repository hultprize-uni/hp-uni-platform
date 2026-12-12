"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SURFACE } from "@/components/admin/ui";
import { NoTeamNotice } from "@/components/portal/no-team-notice";
import motion from "@/components/portal/portal.module.css";
import { DeliverableCard } from "./deliverable-card";
import { submitDeliverable } from "./submit-deliverable";
import type { DeliverableView } from "@/lib/actions/deliverables";

const CARD_IMAGES = ["/fotos/proyecto-1.webp", "/fotos/proyecto-2.webp", "/fotos/proyecto-3.webp"];

interface DeliverablesDashboardProps {
  initialDeliverables: DeliverableView[];
  initialError?: string | null;
}

export function DeliverablesDashboard({
  initialDeliverables,
  initialError,
}: DeliverablesDashboardProps) {
  const [deliverables, setDeliverables] = React.useState<DeliverableView[]>(
    initialDeliverables
  );
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [uploadingKey, setUploadingKey] = React.useState<string | null>(null);
  const [, startTransition] = React.useTransition();

  const handleUpload = async (
    key: string,
    payload: { file?: File; videoUrl?: string }
  ): Promise<{ success: boolean; message: string }> => {
    setFeedback(null);
    setUploadingKey(key);

    try {
      const res = await submitDeliverable(key, payload);

      if (res.success && res.data) {
        const updated = res.data;
        startTransition(() => {
          setDeliverables((prev) =>
            prev.map((item) => (item.key === updated.key ? updated : item))
          );
        });
        setFeedback({ type: "success", message: res.message });
        return { success: true, message: res.message };
      } else {
        const msg = res.message || "Error al procesar el entregable.";
        setFeedback({ type: "error", message: msg });
        return { success: false, message: msg };
      }
    } catch {
      const msg = "Error de conexión al enviar el archivo. Inténtalo de nuevo.";
      setFeedback({ type: "error", message: msg });
      return { success: false, message: msg };
    } finally {
      setUploadingKey(null);
    }
  };

  // Si no está registrado en un equipo
  if (initialError?.includes("equipo")) return <NoTeamNotice />;

  const uploadedCount = deliverables.filter(
    (d) => d.status === "SUBIDO" || d.status === "RECIBIDO"
  ).length;

  return (
    <div className="space-y-6">
      {/* Banner de progreso de entregas */}
      <div className={`${SURFACE} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5`}>
        <div>
          <h2 className="text-base font-semibold">
            Progreso de entrega: {uploadedCount} de {deliverables.length} completados
          </h2>
          <p className="mt-0.5 text-xs text-white/60 sm:text-sm">
            Completa todos los entregables antes de la fecha límite para que el jurado pueda evaluarlos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 w-32 overflow-hidden rounded-full bg-white/10 sm:w-44">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-pink to-brand-pink-3 transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{
                width: deliverables.length
                  ? `${(uploadedCount / deliverables.length) * 100}%`
                  : "0%",
              }}
            />
          </div>
          <span className="text-sm font-semibold tabular-nums text-white/80">
            {deliverables.length
              ? Math.round((uploadedCount / deliverables.length) * 100)
              : 0}
            %
          </span>
        </div>
      </div>

      {/* Alertas globales de feedback */}
      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "destructive" : "default"}
          className={
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
              : ""
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="size-4" />
          )}
          <AlertTitle>
            {feedback.type === "success" ? "Operación exitosa" : "Atención"}
          </AlertTitle>
          <AlertDescription className="text-xs sm:text-sm">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Grid de Entregables */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {deliverables.map((item, index) => (
          <div key={item.key} className={`${motion.rise} flex`} style={{ "--i": index } as React.CSSProperties}>
            <DeliverableCard
              deliverable={item}
              onUpload={handleUpload}
              isUploading={uploadingKey === item.key}
              position={index + 1}
              image={CARD_IMAGES[index % CARD_IMAGES.length]}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
