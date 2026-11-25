import type { NextConfig } from "next";

const indexing = process.env.SITE_INDEXING === "true";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Nadie puede meter la web dentro de otra página, ni cambiar a dónde envían los formularios.
  // En Internet, además, solo se cargan programas de la propia web (en desarrollo Next necesita más permisos).
  { key: "Content-Security-Policy", value: `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'${process.env.NODE_ENV === "production" ? "; script-src 'self' 'unsafe-inline'" : ""}` },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // En Internet, obliga a usar siempre la conexión segura (https).
  ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
  // Mientras la web no esté autorizada para publicarse, se pide a los buscadores no indexarla.
  ...(indexing ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Nada privado ni de trabajo interno debe viajar en el paquete del servidor.
  outputFileTracingExcludes: {
    "/*": [".data/**", ".env*", "docs/**", "graphify-out/**", "tests/**", "supabase/**", "scripts/**", ".claude/**", ".playwright-mcp/**", "*.tsbuildinfo"],
  },
  outputFileTracingIncludes: { "/*": ["src/assets/marca/*.webp"] },
  // El indicador de desarrollo tapaba el botón de WhatsApp en celular. Los errores se siguen mostrando.
  devIndicators: false,
  experimental: {
    // Las fotos se reducen en el navegador antes de enviarse; este límite es un respaldo.
    serverActions: { bodySizeLimit: "25mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
