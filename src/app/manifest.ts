import type { MetadataRoute } from "next";

/** Permite "Agregar a pantalla de inicio" en el celular, con el logo de DIVEKA como ícono. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DIVEKA Impresiones 3D",
    short_name: "DIVEKA 3D",
    description: "Productos y trabajos personalizados con impresión 3D. Tus ideas, toman forma.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#111216",
    theme_color: "#111216",
    lang: "es-EC",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
