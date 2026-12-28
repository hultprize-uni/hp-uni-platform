import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La calidad 90 se reserva para la fotografía de fondo de la portada.
  images: { formats: ['image/avif', 'image/webp'], qualities: [75, 90] },
  // Rutas anteriores del CMS, por si quedaron guardadas en marcadores.
  async redirects() {
    return Object.entries({
      '/admin/cronograma': '/admin/cms/cronograma',
      '/admin/bootcamp': '/admin/cms/bootcamp',
      '/admin/aliados': '/admin/cms/aliados',
      '/admin/inicio': '/admin/cms/portada',
      '/admin/textos-inicio': '/admin/cms/portada',
      '/admin/ganadores': '/admin/cms/nosotros',
    }).map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  experimental: {
    serverActions: {
      // Entregables (Issue #8): archivos de hasta 10 MB + margen del FormData.
      bodySizeLimit: "11mb",
    },
  },
};

export default nextConfig;
