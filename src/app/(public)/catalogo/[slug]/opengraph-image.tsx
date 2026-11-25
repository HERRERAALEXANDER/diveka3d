import { ImageResponse } from "next/og";
import { formatMoney } from "@/lib/links";
import { BRAND, OG_SIZE, pngDataUrl, Wordmark } from "@/lib/og";
import { getPublishedProduct } from "@/lib/services/catalog";

// Vista previa de un PRODUCTO al compartir su enlace: foto real, nombre y precio (solo si está registrado).
export const alt = "Producto de DIVEKA Impresiones 3D";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublishedProduct(slug);
  const photo = p ? await pngDataUrl(p.images[0]?.path_lg, { max: 900 }) : null;
  const price = p ? formatMoney(p.price) : null;
  const largo = (p?.name.length ?? 0) > 26; // un nombre largo empujaba el precio fuera de la imagen
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BRAND.charcoal, color: BRAND.white }}>
        <div style={{ width: 630, height: 630, display: "flex", alignItems: "center", justifyContent: "center", background: BRAND.graphite }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" style={{ width: 630, height: 630, objectFit: "cover" }} />
          ) : (
            await Wordmark({ variante: "completo", height: 300 })
          )}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 48px 40px" }}>
          {await Wordmark({ variante: "horizontal", height: 72 })}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, letterSpacing: 4, color: BRAND.gold }}>PRODUCTO DISPONIBLE</div>
            <div style={{ marginTop: 12, fontSize: largo ? 40 : 54, fontWeight: 700, lineHeight: 1.1 }}>{p?.name ?? "DIVEKA Impresiones 3D"}</div>
            {p?.short_description && <div style={{ marginTop: 14, fontSize: largo ? 22 : 26, color: BRAND.muted, lineHeight: 1.3 }}>{p.short_description.slice(0, 90)}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 20, color: BRAND.muted }}>PRECIO</div>
              <div style={{ display: "flex", alignItems: "flex-end", fontSize: 48, fontWeight: 700 }}>
                {price ?? "A cotizar"}
                {price && p?.price_note ? <span style={{ fontSize: 24, color: BRAND.muted, marginLeft: 10, marginBottom: 8, alignSelf: "flex-end" }}>{p.price_note.toLowerCase()}</span> : null}
              </div>
            </div>
            <div style={{ display: "flex", flexShrink: 0, whiteSpace: "nowrap", padding: "12px 22px", borderRadius: 999, background: "#25D366", color: "#062b14", fontSize: 22 }}>Cotiza por WhatsApp</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
