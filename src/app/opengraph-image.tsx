import { ImageResponse } from "next/og";
import { BRAND, OG_SIZE, pngDataUrl, Wordmark } from "@/lib/og";
import { getSettings } from "@/lib/services/settings";

// Vista previa general de la web cuando se comparte el enlace (WhatsApp, Facebook…).
export const alt = "DIVEKA Impresiones 3D — Tus ideas, toman forma";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image() {
  const s = await getSettings();
  const logo = await pngDataUrl(s.logo_path, { trim: true, max: 700 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `radial-gradient(ellipse at 50% 35%, #26282e 0%, ${BRAND.charcoal} 70%)`, color: BRAND.white }}>
        <Wordmark logo={logo} height={220} />
        <div style={{ marginTop: 36, fontSize: 64, fontWeight: 700 }}>{s.slogan}</div>
        <div style={{ marginTop: 16, display: "flex", fontSize: 30, color: BRAND.gold, letterSpacing: 3 }}>
          IMPRESIÓN 3D PERSONALIZADA{s.city ? ` · ${s.city.toUpperCase()}` : ""}
        </div>
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 8, background: BRAND.gold }} />
      </div>
    ),
    size,
  );
}
