import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La calidad 90 se reserva para la fotografía de fondo de la portada.
  images: { formats: ['image/avif', 'image/webp'], qualities: [75, 90] },
  experimental: {
    serverActions: {
      // Entregables (Issue #8): archivos de hasta 10 MB + margen del FormData.
      bodySizeLimit: "11mb",
    },
  },
};

export default nextConfig;
