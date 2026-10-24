import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Megatron's Workstation",
    short_name: 'Megatron',
    description: 'Your premium co-working hub — 24/7 solar power, Starlink internet, and a community of builders.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f8f2',
    theme_color: '#f5f8f2',
    icons: [
      // Megatron's app icon (public/pwa-icon). The maskable one keeps the mark inside the safe circle.
      { src: '/pwa-icon/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icon/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
