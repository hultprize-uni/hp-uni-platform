"use client";

import { createClient } from "@/lib/supabase/client";
import {
  confirmDeliverableUploadAction,
  requestDeliverableUploadAction,
  saveDeliverableLinkAction,
  type DeliverableView,
} from "@/lib/actions/deliverables";
import type { ActionResult } from "@/lib/actions/types";

/**
 * Envía un entregable en tres pasos: el servidor autoriza la subida, el navegador envía el archivo directo
 * a Supabase Storage (sin pasar por el servidor, cuyo límite de cuerpo es de 4,5 MB en Vercel) y el servidor
 * verifica el objeto almacenado antes de registrarlo. Los enlaces de video se guardan en un solo paso.
 */
export async function submitDeliverable(
  key: string,
  payload: { file?: File; videoUrl?: string },
): Promise<ActionResult<DeliverableView>> {
  if (typeof payload.videoUrl === "string") return saveDeliverableLinkAction({ key, videoUrl: payload.videoUrl });

  const file = payload.file;
  if (!file) return { success: false, message: "Selecciona un archivo." };

  const head = Array.from(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
  const request = await requestDeliverableUploadAction({
    key,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
    head,
  });
  if (!request.success || !request.data) return { success: false, message: request.message, errors: request.errors };

  const { bucket, path, token, contentType } = request.data;
  const { error } = await createClient().storage.from(bucket).uploadToSignedUrl(path, token, file, { contentType });
  if (error) return { success: false, message: "No se pudo subir el archivo. Revisa tu conexión e inténtalo nuevamente." };

  return confirmDeliverableUploadAction({ key, path });
}
