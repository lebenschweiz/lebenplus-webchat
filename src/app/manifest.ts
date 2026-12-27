import type { MetadataRoute } from "next";

// Macht Lebenplus auf dem Handy installierbar (Startbildschirm, eigenes Fenster).
// Dieselben Angaben nutzt später auch die native App-Hülle.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Lebenplus",
    short_name: "Lebenplus",
    description: "Dein Begleiter für Job, Wohnen und Umzug in die Schweiz.",
    lang: "de",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#070b14",
    theme_color: "#1d4ed8",
    categories: ["lifestyle", "productivity", "social"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Chatgruppen", url: "/gruppen" },
      { name: "Konto", url: "/konto" },
    ],
  };
}
