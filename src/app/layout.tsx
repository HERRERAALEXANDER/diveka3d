import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const indexing = process.env.SITE_INDEXING === "true";
const supabaseOrigin = process.env.DATA_BACKEND === "supabase" && process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : null;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "DIVEKA Impresiones 3D — Tus ideas, toman forma", template: "%s | DIVEKA Impresiones 3D" },
  description: "Productos y trabajos personalizados con impresión 3D. Cuéntanos tu idea y te cotizamos por WhatsApp.",
  applicationName: "DIVEKA Impresiones 3D",
  openGraph: {
    type: "website",
    locale: "es_EC",
    siteName: "DIVEKA Impresiones 3D",
    title: "DIVEKA Impresiones 3D — Tus ideas, toman forma",
    description: "Productos y trabajos personalizados con impresión 3D.",
  },
  // Mientras no se autorice la publicación, los buscadores no deben mostrar la web.
  icons: { apple: [{ url: "/icono-180.png", sizes: "180x180", type: "image/png" }] },
  appleWebApp: { capable: true, title: "DIVEKA 3D", statusBarStyle: "black-translucent" },
  robots: indexing ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#111216", width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-scroll-behavior="smooth" className={inter.variable}>
      <head>
        {/* La web ya es oscura: las extensiones de modo oscuro no deben volver a cambiar los colores. */}
        <meta name="darkreader-lock" />
        {/* Conectar antes al servidor de fotos (Supabase) para que las imágenes carguen más rápido. */}
        {supabaseOrigin && <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />}
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
