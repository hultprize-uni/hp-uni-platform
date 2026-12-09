"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isTrackablePath } from "@/lib/analytics/visits";

/** Envía una visita anónima por cada página pública que se abre; los paneles y el login no se registran. */
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!isTrackablePath(pathname)) return;
    // keepalive permite que la solicitud termine aunque la persona cambie de página enseguida.
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);
  return null;
}
