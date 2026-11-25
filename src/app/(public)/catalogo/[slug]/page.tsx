import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { ProductBadge } from "@/components/public/Cards";
import { Gallery } from "@/components/public/Gallery";
import { Protegido } from "@/components/public/Protegido";
import { WhatsAppIcon } from "@/components/public/Icons";
import { AVAILABILITY_LABEL } from "@/lib/domain/labels";
import { formatMoney, productWhatsappMessage, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { getPublishedProduct } from "@/lib/services/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublishedProduct((await params).slug);
  if (!p) return { title: "Producto no encontrado" };
  const description = p.short_description ?? p.description?.slice(0, 160) ?? `${p.name} — DIVEKA Impresiones 3D`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/catalogo/${p.slug}` },
    // La imagen para compartir la genera opengraph-image.tsx (foto + nombre + precio registrado + logo).
    openGraph: { title: p.name, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const p = await getPublishedProduct((await params).slug);
  if (!p) notFound(); // los productos ocultos o en borrador no existen para el público
  const { settings, siteUrl } = await getPublicContext();
  const url = `${siteUrl}/catalogo/${p.slug}`;
  const price = formatMoney(p.price);

  // Datos estructurados SOLO con información registrada (sin inventar precio ni existencias).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    ...(p.description || p.short_description ? { description: p.description ?? p.short_description } : {}),
    ...(p.images.length ? { image: p.images.map((i) => (i.url_lg.startsWith("http") ? i.url_lg : `${siteUrl}${i.url_lg}`)) } : {}),
    brand: { "@type": "Brand", name: settings.business_name },
    ...(p.price !== null ? { offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: "USD", url } } : {}),
  };

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-6 text-sm text-muted" aria-label="Ruta">
        <Link href="/catalogo" className="hover:text-gold-soft">Catálogo</Link>
        {p.category && (
          <>
            {" / "}
            <Link href={`/catalogo?categoria=${p.category.slug}`} className="hover:text-gold-soft">{p.category.name}</Link>
          </>
        )}
      </nav>
      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div className="md:sticky md:top-28 md:self-start">{p.images.length ? <Protegido nombre="galería" respaldo={<Photo src={p.images[0].url_sm} alt={p.name} />}><Gallery images={p.images} title={p.name} transition={`foto-${p.slug}`} /></Protegido> : <div className="card overflow-hidden"><Photo src={null} alt={p.name} /></div>}</div>
        <div className="space-y-6">
          <div className="space-y-3">
            <ProductBadge />
            <h1 className="font-display text-4xl leading-[1.08] break-words hyphens-auto xl:text-5xl">{p.name}</h1>
            {p.short_description && <p className="text-lg text-cream/85">{p.short_description}</p>}
          </div>
          <div className="placa lux space-y-1 p-6">
            <p className="text-sm text-muted">Precio</p>
            <p className="dato text-5xl font-semibold"><span className="oro-texto">{price ?? "A cotizar"}</span></p>
            {price && p.price_note && <p className="text-sm text-muted">{p.price_note}</p>}
            <p className="text-sm text-cream/85">{AVAILABILITY_LABEL[p.availability]}{p.availability_note ? ` · ${p.availability_note}` : ""}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/personaliza?producto=${p.id}`} className="btn-gold px-7 text-base">Cotizar este producto</Link>
            <a
              href={whatsappLink(settings.whatsapp_number, productWhatsappMessage(p.name, url))}
              target="_blank"
              rel="noopener noreferrer"
              data-track="whatsapp_click"
              className="btn btn-wa px-7 text-base"
            >
              <WhatsAppIcon className="h-5 w-5" /> Consultar por WhatsApp
            </a>
          </div>
          {p.description && (
            <section>
              <h2 className="sello mb-3 text-xs">Descripción</h2>
              <p className="whitespace-pre-line text-cream/90">{p.description}</p>
            </section>
          )}
          {p.features.length > 0 && (
            <section>
              <h2 className="sello mb-3 text-xs">Características</h2>
              <ul className="dato space-y-1.5">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-cream/90"><span aria-hidden className="text-gold">◆</span>{f}</li>
                ))}
              </ul>
            </section>
          )}
          {p.customization_options.length > 0 && (
            <section>
              <h2 className="sello mb-3 text-xs">Puedes personalizar</h2>
              <ul className="flex flex-wrap gap-2">
                {p.customization_options.map((o) => (
                  <li key={o} className="rounded-md border border-line px-3.5 py-1.5 text-sm text-cream/85">{o}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
