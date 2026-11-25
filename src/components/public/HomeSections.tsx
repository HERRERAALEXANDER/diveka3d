/// <reference types="react/experimental" />
import { ViewTransition } from "react";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Cine } from "@/components/public/Cine";
import { Foto3D } from "@/components/public/Foto3D";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/public/Icons";
import { Revelar } from "@/components/public/Revelar";
import { AVAILABILITY_LABEL } from "@/lib/domain/labels";
import type { Product } from "@/lib/domain/types";
import { formatMoney } from "@/lib/links";
import type { MediaView } from "@/lib/services/media";

/**
 * PRODUCTO DESTACADO: cuando hay pocos productos, se muestra uno grande
 * (foto grande + datos reales registrados en el panel). Nada inventado.
 */
export function ProductSpotlight({ p, whatsappHref, heading: Heading = "h3" }: { p: Product & { cover: MediaView | null }; whatsappHref: string; heading?: "h2" | "h3" }) {
  const price = formatMoney(p.price);
  return (
    <article className="placa lux grid overflow-hidden md:grid-cols-2">
      <Link href={`/catalogo/${p.slug}`} className="block self-center p-3 sm:p-5" tabIndex={-1} aria-hidden>
        <Cine efecto="expande">
          <Foto3D>
            <div data-capa>
              <ViewTransition name={`foto-${p.slug}`} share="morfo" default="none">
                <Photo src={p.cover?.url_lg} alt="" ratio="aspect-square" />
              </ViewTransition>
            </div>
          </Foto3D>
        </Cine>
      </Link>
      <div className="flex flex-col justify-center p-7 sm:p-10">
        <p className="sello text-xs">Producto destacado</p>
        <Heading className="font-display mt-4 text-3xl leading-[1.1] break-words hyphens-auto lg:text-4xl xl:text-5xl">
          <Link href={`/catalogo/${p.slug}`} className="transition-colors hover:text-gold-soft">{p.name}</Link>
        </Heading>
        {p.short_description && <p className="mt-3 text-lg text-cream/90">{p.short_description}</p>}
        {p.features.length > 0 && (
          <ul className="mt-6 space-y-2.5">
            {p.features.slice(0, 5).map((f) => (
              <li key={f} className="flex items-start gap-3 text-cream">
                <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-gold" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                  <path d="m5 12 5 5L20 7" />
                </svg>
                <span className="dato text-[0.95rem]">{f}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-6">
          <div>
            <p className="text-sm text-muted">Precio</p>
            <p className="dato mt-1 text-3xl font-semibold sm:text-[2.6rem]">
              <span className="oro-texto">{price ?? "A cotizar"}</span>
              {price && p.price_note && <span className="ml-2 font-sans text-base font-normal tracking-normal text-muted">{p.price_note.toLowerCase()}</span>}
            </p>
          </div>
          <p className="flex items-center gap-2 text-sm text-cream"><span aria-hidden className="h-2 w-2 rounded-full bg-gold" />{AVAILABILITY_LABEL[p.availability]}</p>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row md:flex-col xl:flex-row">
          <Link href={`/personaliza?producto=${p.id}`} className="btn-gold px-6">Cotizar este producto</Link>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn btn-wa px-6">
            <WhatsAppIcon className="h-4 w-4" /> Preguntar por WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}

/** Preguntas frecuentes: respuestas basadas SOLO en cómo funciona DIVEKA (sin promesas de tiempos ni precios). */
const FAQ = [
  {
    q: "¿Cómo pido una cotización?",
    a: "Escríbenos por WhatsApp o llena el formulario de “Personaliza tu idea”. Cuéntanos qué necesitas, cuántas piezas y para cuándo. Puedes adjuntar hasta 5 fotos de referencia.",
  },
  {
    q: "¿Pedir una cotización me obliga a comprar?",
    a: "No. Enviar una solicitud no es una compra ni un pedido confirmado. Primero te enviamos la propuesta y tú decides.",
  },
  {
    q: "¿Cuánto cuesta una pieza personalizada?",
    a: "Depende del tamaño, la cantidad y los detalles de tu idea; por eso cotizamos cada pedido. En el catálogo, los productos muestran su precio cuando ya está definido.",
  },
  {
    q: "¿Puedo pedir algo que no está en el catálogo?",
    a: "Sí. Para eso está “Personaliza tu idea”: cuéntanos lo que imaginas y revisamos si podemos hacerlo.",
  },
  {
    q: "¿Qué diferencia hay entre el Catálogo y Nuestros trabajos?",
    a: "El Catálogo tiene los productos que ofrecemos a la venta. Nuestros trabajos son ejemplos de piezas que ya hicimos; si te gusta uno, te cotizamos algo parecido.",
  },
  {
    q: "¿Cómo recibo mi pedido?",
    a: "Cuando apruebas la cotización y terminamos tu pieza, coordinamos contigo la entrega por WhatsApp.",
  },
];

export function Faq() {
  return (
    <Revelar className="faq placa divide-y divide-line overflow-hidden">
      {FAQ.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-left font-semibold transition-colors hover:text-gold-soft [&::-webkit-details-marker]:hidden">
            {f.q}
            <span aria-hidden className="flex ficha h-8 w-8 shrink-0 items-center justify-center text-gold-soft transition-transform duration-300 group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-[70ch] px-6 pb-6 leading-relaxed text-cream/85">{f.a}</p>
        </details>
      ))}
    </Revelar>
  );
}

/** Franja de redes sociales: invita a ver el trabajo real en Instagram y TikTok. */
export function SocialBand({ instagram, tiktok }: { instagram: string | null; tiktok: string | null }) {
  if (!instagram && !tiktok) return null;
  const handle = (url: string) => "@" + (url.match(/(?:instagram\.com|tiktok\.com)\/@?([^/?]+)/)?.[1] ?? "diveka3d");
  const items = [
    instagram && { href: instagram, label: "Instagram", Icon: InstagramIcon, track: "instagram_click" },
    tiktok && { href: tiktok, label: "TikTok", Icon: TikTokIcon, track: "tiktok_click" },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof InstagramIcon; track: string }[];
  return (
    <Revelar className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
      <div>
        <h2 className="section-title">Sigue nuestro trabajo día a día</h2>
        <p className="mt-4 max-w-lg text-lg text-muted">Mira las piezas que hacemos y cómo las imprimimos.</p>
      </div>
      <ul className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
        {items.map(({ href, label, Icon, track }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              data-track={track}
              className="lux card card-hover flex items-center gap-4 px-6 py-5"
            >
              <span className="ficha flex h-11 w-11 items-center justify-center text-gold-soft">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted">{handle(href)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Revelar>
  );
}
