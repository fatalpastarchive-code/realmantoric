import type { MetadataRoute } from "next";

/** What a phone needs to know to keep Mantoric as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mantoric",
    short_name: "Mantoric",
    description: "A quiet, text-only place for men to talk.",
    start_url: "/social/feed",
    scope: "/",
    display: "standalone",
    background_color: "#030303",
    theme_color: "#030303",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
