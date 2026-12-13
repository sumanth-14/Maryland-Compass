import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maryland Compass",
    short_name: "Maryland Compass",
    description: "An independent, unofficial helper for questions about Maryland state services. Not a government website.",
    start_url: "/chat",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFC82E",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
