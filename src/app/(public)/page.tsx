/**
 * PORTADA PÚBLICA DE DIVEKA — carbono y oro:
 *  1. Portada: eslogan, presentación, botones "Personaliza tu idea" y "Ver catálogo", impresora interactiva (o foto o video real).
 *  2. Franja de confianza: cómo trabajamos (sin promesas inventadas).
 *  3. Categorías, dibujadas como piezas impresas por capas.
 *  4. Productos disponibles: lo que DIVEKA vende.
 *  5. Trabajos realizados: portafolio, separado del catálogo.
 *  6. Cómo funciona: personalización, confirmación, fabricación y entrega.
 *  7. Preguntas frecuentes.
 *  8. Redes sociales y cierre: invitación a cotizar.
 * El botón fijo de WhatsApp está en el layout y se ve en toda la web.
 */
import Link from "next/link";
import { Cine, FotoCine } from "@/components/public/Cine";
import { CategoriaCard } from "@/components/public/CategoriaCard";
import { ProductCard, WorkCard } from "@/components/public/Cards";
import { HeroMedia } from "@/components/public/HeroMedia";
import { Faq, ProductSpotlight, SocialBand } from "@/components/public/HomeSections";
import { WhatsAppIcon } from "@/components/public/Icons";
import { PiezaCapas } from "@/components/public/PiezaCapas";
import { PrintScene } from "@/components/public/PrintScene";
import { PrinterStage } from "@/components/public/PrinterStage";
import { Protegido } from "@/components/public/Protegido";
import { Revelar } from "@/components/public/Revelar";
import { publicUrl } from "@/lib/files";
import { displayPhone, GENERAL_WHATSAPP_MESSAGE, sentenceCase, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { listPublishedProducts } from "@/lib/services/catalog";
import { listPublishedWorks } from "@/lib/services/works";

/** Proceso real de DIVEKA: sin tiempos ni precios prometidos. */
const STEPS = [
  { title: "Cuéntanos tu idea", text: "Por el formulario o por WhatsApp. Puedes enviar fotos, dibujos o un trabajo nuestro como referencia. No necesitas crear una cuenta." },
  { title: "Te cotizamos", text: "Revisamos qué se puede personalizar (colores, nombres, tamaño) y te enviamos la propuesta con el precio." },
  { title: "Confirmas", text: "Nada se fabrica hasta que tú apruebas la cotización. Ahí tu solicitud se convierte en pedido." },
  { title: "Diseñamos y fabricamos", text: "Preparamos el diseño, lo imprimimos en 3D y le damos el acabado. Te avisamos cuando está listo." },
  { title: "Entrega", text: "Coordinamos contigo por WhatsApp cómo y dónde recibir tu pedido." },
];

export default async function HomePage() {
  const { settings, siteUrl, logoUrl, categories } = await getPublicContext();
  const [works, products, allProducts] = await Promise.all([
    listPublishedWorks({ limit: 6 }),
    listPublishedProducts({ limit: 6 }),
    listPublishedProducts({}),
  ]);
  const heroImg = works[0]?.cover ?? null;
  // La portada ya usa el primero: la escena prefiere otro trabajo con foto.
  const escena = works.slice(1).find((w) => w.cover) ?? works.find((w) => w.cover);
  const videoUrl = publicUrl(settings.hero_video_path);
  const wa = whatsappLink(settings.whatsapp_number, GENERAL_WHATSAPP_MESSAGE);
  const shipping = settings.shipping_confirmed && settings.shipping_note ? settings.shipping_note : null;

  // Cada categoría lleva su pieza animada y hasta 6 fotos reales de sus productos para el carrusel.
  const catTiles = categories.map((c) => {
    const inCat = allProducts.filter((p) => p.category_id === c.id);
    return { ...c, fotos: inCat.flatMap((p) => (p.cover ? [p.cover.url_sm] : [])).slice(0, 6), count: inCat.length };
  });

  // Datos del negocio para Google (solo información registrada: nada de horarios ni precios inventados).
  const abs = (u: string | null) => (u ? (u.startsWith("http") ? u : `${siteUrl}${u}`) : undefined);
  const businessLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.business_name,
    slogan: settings.slogan,
    url: siteUrl,
    telephone: `+${settings.whatsapp_number}`,
    ...(logoUrl ? { logo: abs(logoUrl), image: abs(logoUrl) } : {}),
    ...(settings.city ? { address: { "@type": "PostalAddress", addressLocality: settings.city, addressCountry: "EC" } } : {}),
    ...(settings.about ? { description: settings.about } : {}),
    sameAs: [settings.instagram_url, settings.tiktok_url, settings.facebook_url].filter(Boolean),
  };
  const [sloganA, sloganB] = settings.slogan.includes(",") ? [settings.slogan.split(",")[0] + ",", settings.slogan.split(",").slice(1).join(",").trim()] : ["", settings.slogan];

  const social = (settings.instagram_url || settings.tiktok_url) && (
    <section className="py-16 sm:py-24" aria-label="Redes sociales">
      <div className="container-page">
        <SocialBand instagram={settings.instagram_url} tiktok={settings.tiktok_url} />
      </div>
    </section>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessLd).replace(/</g, "\\u003c") }} />

      {/* 1. PORTADA */}
      <section className="portada relative">
        <Cine efecto="portada">
        <div className="container-page grid items-center gap-x-10 gap-y-8 py-10 sm:py-14 lg:min-h-[calc(100svh-5rem-6.5rem)] lg:grid-cols-[1.08fr_1fr] lg:py-8">
          <div data-fondo="60">
            <p className="sello rise text-xs sm:text-sm">
              Diseño a medida y fabricación de precisión
            </p>
            <h1 className="titular rise rise-1 mt-7 lg:mt-8">
              {sloganA && <span className="block">{sloganA}</span>}{" "}
              <span className="oro-texto block">{sloganB}</span>
            </h1>
            <p className="rise rise-2 mt-7 max-w-lg lg:mt-8 text-lg leading-relaxed text-cream/90">
              En <span translate="no" className="font-medium text-cream">DIVEKA</span> convertimos tus ideas en piezas reales: regalos, reconocimientos, figuras y repuestos fabricados a tu medida.
            </p>
            <div className="rise rise-3 mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/personaliza" className="btn-gold px-8 py-3.5 text-base">Personaliza tu idea</Link>
              <Link href="/catalogo" className="btn-outline px-8 py-3.5 text-base">Ver catálogo</Link>
            </div>
            <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="rise rise-3 mt-8 inline-flex min-h-11 items-center gap-2 text-sm text-cream/90 transition-colors hover:text-gold-soft">
              <WhatsAppIcon className="h-4 w-4 text-[#2bd46c]" /> ¿Prefieres escribirnos? <span className="dato">{displayPhone(settings.whatsapp_number)}</span>
            </a>
          </div>

          <div className="mx-auto w-full max-w-[38rem]" data-fondo="140" data-escala="0.9">
            {!videoUrl && !heroImg ? <Protegido nombre="impresora 3D" respaldo={<PrintScene />}><PrinterStage /></Protegido> : <div className="relative">
              <div className="imprimir relative aspect-[4/3] overflow-hidden rounded-t-2xl bg-surface-2 sm:aspect-[5/4] lg:aspect-[4/5]">
                <HeroMedia videoUrl={videoUrl} posterUrl={heroImg?.url_lg ?? null} posterSmUrl={heroImg?.url_sm ?? null} alt={videoUrl ? "Video del trabajo de DIVEKA" : heroImg?.alt || "Trabajo de DIVEKA"} />
              </div>
              <span className="base-impresion" aria-hidden />
            </div>}
          </div>
        </div>

        </Cine>

        {/* 2. FRANJA DE CONFIANZA */}
        <div className="franja z-10">
          <ul className="container-page grid grid-cols-2 gap-y-6 py-7 lg:grid-cols-4 lg:pr-20 min-[90rem]:pr-6">
            {[
              ["Sin crear cuenta", "Pides tu cotización en minutos."],
              ["Hecho a tu medida", "Colores, nombres y detalles."],
              ["Cotizar es gratis", "Nada se fabrica sin tu aprobación."],
              shipping ? ["Envíos", shipping] : ["Atención por WhatsApp", "Te respondemos personalmente."],
            ].map(([t, d]) => (
              <li key={t} className="border-l border-gold/50 pr-3 pl-4">
                <span className="block font-semibold text-gold-soft">{t}</span>
                <span className="mt-0.5 block text-sm text-muted">{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. CATEGORÍAS */}
      {catTiles.length > 0 && (
        <section className="py-16 sm:py-24" aria-labelledby="t-categorias">
          <div className="container-page">
            <SectionHead id="t-categorias" title="¿Qué quieres crear?" href="/catalogo" link="Ver catálogo" />
            <Revelar modo="grupo" as="ul" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {catTiles.map((c) => (
                <li key={c.id}>
                  <CategoriaCard
                    href={`/catalogo?categoria=${c.slug}`}
                    fotos={c.fotos}
                    pieza={<Cine efecto="crece" className="mx-auto mt-5 w-4/5"><PiezaCapas nombre={c.name} id={c.slug} className="w-full" /></Cine>}
                  >
                    <span className="relative mt-auto flex items-center justify-between gap-3 border-t border-line p-4 sm:p-5">
                      <span className="min-w-0">
                        <span className="font-display block text-lg leading-tight sm:text-xl">{sentenceCase(c.name)}</span>
                        <span className="mt-1 block text-sm text-muted">{c.count ? `${c.count} producto${c.count === 1 ? "" : "s"}` : "Cotiza a tu medida"}</span>
                      </span>
                      <span aria-hidden className="cat-flecha hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex">→</span>
                    </span>
                  </CategoriaCard>
                </li>
              ))}
            </Revelar>
          </div>
        </section>
      )}

      {/* 4. PRODUCTOS DISPONIBLES */}
      {products.length > 0 && (
        <section className="franja py-16 sm:py-24" aria-labelledby="t-productos">
          <div className="container-page">
            <SectionHead id="t-productos" title="Productos disponibles" text="Lo que DIVEKA ofrece. Si buscas algo distinto, lo hacemos a tu medida." href="/catalogo" link="Ver todos" />
            {products.length <= 2 ? (
              <div className="space-y-6">
                {products.map((p) => (
                  <ProductSpotlight key={p.id} p={p} whatsappHref={whatsappLink(settings.whatsapp_number, `Hola DIVEKA, me interesa el producto: ${p.name}`)} />
                ))}
              </div>
            ) : (
              <Revelar modo="grupo" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => <div key={p.id} className="grid"><ProductCard p={p} /></div>)}
              </Revelar>
            )}
          </div>
        </section>
      )}

      {/* Escena de cine con la foto de un trabajo real (si hay). */}
      {escena?.cover && <FotoCine src={escena.cover.url_lg} srcSm={escena.cover.url_sm} alt={escena.cover.alt || escena.title} titulo={escena.title} />}

      {/* 5. TRABAJOS REALIZADOS */}
      {works.length > 0 && <section className="py-16 sm:py-24" aria-labelledby="t-trabajos">
        <div className="container-page">
          <SectionHead id="t-trabajos" title="Trabajos realizados" text="Piezas reales que ya fabricamos. No son productos a la venta: si te gusta una, te hacemos algo parecido." href="/trabajos" link="Ver portafolio" />
          <Revelar modo="grupo" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {works.map((w) => <div key={w.id} className="grid"><WorkCard w={w} /></div>)}
          </Revelar>
        </div>
      </section>}
      {/* Sin trabajos publicados, las redes ocupan su lugar: ahí sí se ven piezas reales. */}
      {!works.length && social}

      {/* 6. CÓMO FUNCIONA */}
      <section className="franja py-16 sm:py-24" aria-labelledby="t-proceso">
        <div className="container-page">
          <Revelar className="max-w-4xl">
            <h2 id="t-proceso" className="section-title">De tu idea a tus manos, paso a paso</h2>
            <p className="mt-4 text-lg text-muted">Así trabajamos cada pedido personalizado.</p>
          </Revelar>
          <Revelar modo="capas" as="ol" className="mt-12 grid gap-x-6 gap-y-9 md:grid-cols-2 lg:mt-8 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-5 lg:block">
                <span className="capas-paso" aria-hidden>
                  {STEPS.map((x, n) => <i key={x.title} data-lista={n <= i || undefined} />)}
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg leading-snug lg:mt-6"><span className="cifra3d">{i + 1}.</span> {s.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </Revelar>
          <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link href="/personaliza" className="btn-gold px-8 py-3.5 text-base">Empezar mi solicitud</Link>
            {shipping && <p className="text-sm text-muted">{shipping}</p>}
          </div>
        </div>
      </section>

      {/* 7. PREGUNTAS FRECUENTES */}
      <section className="py-16 sm:py-24" aria-labelledby="t-faq">
        <div className="container-page grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <Revelar>
            <h2 id="t-faq" className="section-title">Lo que más nos preguntan</h2>
            <p className="mt-4 max-w-sm text-muted">¿Tienes otra duda? Escríbenos y te respondemos por WhatsApp.</p>
            <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn btn-wa mt-7 px-6">
              <WhatsAppIcon className="h-5 w-5" /> Hacer una pregunta
            </a>
          </Revelar>
          <Faq />
        </div>
      </section>

      {/* 8. REDES Y CIERRE */}
      {works.length > 0 && social}

      <section className="container-page" aria-labelledby="t-personaliza">
        <Cine efecto="crece">
        <div className="cierre-impreso rounded-2xl px-6 py-16 text-center sm:px-12 sm:py-24">
          <h2 id="t-personaliza" className="font-display mx-auto max-w-3xl text-3xl leading-[1.05] sm:text-6xl">¿Tienes una idea? <span className="oro-texto block pb-2">Hagámosla realidad.</span></h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-cream/90">Cuéntanos qué necesitas, cuántas piezas y para cuándo. Te respondemos con una cotización.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/personaliza" className="btn-gold px-8 py-3.5 text-base">Solicitar cotización</Link>
            <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn btn-wa px-8 py-3.5 text-base">
              <WhatsAppIcon className="h-5 w-5" /> Escribir por WhatsApp
            </a>
          </div>
        </div>
        </Cine>
      </section>
    </>
  );
}

function SectionHead({ id, title, text, href, link }: { id: string; title: string; text?: string; href: string; link: string }) {
  return (
    <Revelar className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
      <div className="max-w-2xl">
        <h2 id={id} className="section-title">{title}</h2>
        {text && <p className="mt-4 text-lg text-muted">{text}</p>}
      </div>
      <Link href={href} className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-gold transition-colors hover:text-gold-soft">
        {link}
        <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </Revelar>
  );
}
