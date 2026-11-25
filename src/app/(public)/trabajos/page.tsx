import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { PrintScene } from "@/components/public/PrintScene";
import { Revelar } from "@/components/public/Revelar";
import { WorkCard } from "@/components/public/Cards";
import { Foto3D } from "@/components/public/Foto3D";
import { Photo } from "@/components/Photo";
import { listPublishedProducts } from "@/lib/services/catalog";
import { listPublishedWorks } from "@/lib/services/works";

export const metadata: Metadata = {
  title: "Nuestros trabajos",
  description: "Trabajos realizados por DIVEKA Impresiones 3D: ejemplos reales de piezas personalizadas.",
  alternates: { canonical: "/trabajos" },
};

export default async function WorksPage() {
  const works = await listPublishedWorks();
  // Sin trabajos publicados se muestra la foto real de un producto (si no hay, la ilustración).
  const product = works.length ? undefined : (await listPublishedProducts({})).find((p) => p.cover);
  return (
    <>
    <PageHero eyebrow="Portafolio" title={<>Nuestros trabajos</>} />
    <div className="container-page py-12 sm:py-16">
      {works.length > 0 && <div className="card max-w-3xl border-gold/30 p-4 text-sm text-cream/85">
        <strong className="text-gold-soft">Trabajos realizados:</strong> son ejemplos de piezas que ya hicimos para mostrar acabados y
        posibilidades. No todos están a la venta tal cual; si te gusta uno, te cotizamos algo parecido. Los productos que ofrecemos
        están en el <Link href="/catalogo" className="text-gold-soft underline">catálogo</Link>.
      </div>}
      {works.length ? (
        <Revelar modo="grupo" className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {works.map((w) => <div key={w.id} className="grid"><WorkCard w={w} /></div>)}
        </Revelar>
      ) : (
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="mx-auto w-full max-w-sm">{product ? <Link href={`/catalogo/${product.slug}`} aria-label={product.name} className="block"><Foto3D><Photo src={product.cover?.url_lg} alt={product.name} eager /></Foto3D></Link> : <PrintScene />}</div>
          <div>
          <h2 className="section-title">Estamos preparando nuestro portafolio</h2>
          <p className="mt-4 text-lg text-cream/80">Pronto publicaremos aquí las piezas que hacemos. Mientras tanto, cuéntanos tu idea y la cotizamos.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/catalogo" className="btn-outline">Ver el catálogo</Link>
            <Link href="/personaliza" className="btn-gold">Cotiza tu idea</Link>
          </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
