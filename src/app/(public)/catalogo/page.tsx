import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { CatalogSearch } from "@/components/public/CatalogSearch";
import { ProductCard } from "@/components/public/Cards";
import { ProductSpotlight } from "@/components/public/HomeSections";
import { Protegido } from "@/components/public/Protegido";
import { Revelar } from "@/components/public/Revelar";
import { sentenceCase, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { listPublishedProducts } from "@/lib/services/catalog";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Productos disponibles de DIVEKA Impresiones 3D. Pide tu cotización.",
  alternates: { canonical: "/catalogo" },
};

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ categoria?: string; q?: string }> }) {
  const { categoria, q } = await searchParams;
  const { categories, settings } = await getPublicContext();
  const term = (q ?? "").slice(0, 60);
  const products = await listPublishedProducts({ categorySlug: categoria, q: term });
  const filterHref = (slug?: string) => {
    const params = new URLSearchParams({ ...(slug ? { categoria: slug } : {}), ...(term ? { q: term } : {}) });
    return `/catalogo${params.size ? `?${params}` : ""}`;
  };
  const current = categories.find((c) => c.slug === categoria);

  return (
    <>
    <PageHero eyebrow="Catálogo" title={current ? sentenceCase(current.name) : <>Productos disponibles</>}>
      <p>
        Productos que DIVEKA ofrece. Si buscas algo distinto,{" "}
        <Link href="/personaliza" className="text-gold-soft underline underline-offset-4">pide un diseño personalizado</Link>.
      </p>
    </PageHero>
    <div className="container-page py-12 sm:py-16">
      <Protegido nombre="buscador"><CatalogSearch term={term} category={categoria} /></Protegido>

      {categories.length > 0 && (
        <nav className="mt-6 flex flex-wrap gap-2.5" aria-label="Filtrar por categoría">
          <Link href={filterHref()} scroll={false} className={`btn-sm min-h-11 px-4 text-sm ${!categoria ? "btn-gold" : "btn-outline"}`} aria-current={!categoria ? "page" : undefined}>
            Todas
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={filterHref(c.slug)}
              scroll={false}
              className={`btn-sm min-h-11 px-4 text-sm ${categoria === c.slug ? "btn-gold" : "btn-outline"}`}
              aria-current={categoria === c.slug ? "page" : undefined}
            >
              {sentenceCase(c.name)}
            </Link>
          ))}
        </nav>
      )}
      <p className="dato mt-6 text-sm text-cream/85" role="status">
        {products.length} producto{products.length === 1 ? "" : "s"}{term ? ` para “${term}”` : ""}
      </p>

      {products.length > 0 && products.length <= 2 ? (
        <div className="mt-6 space-y-6">
          {products.map((p) => (
            <ProductSpotlight key={p.id} p={p} heading="h2" whatsappHref={whatsappLink(settings.whatsapp_number, `Hola DIVEKA, me interesa el producto: ${p.name}`)} />
          ))}
        </div>
      ) : products.length ? (
        <Revelar modo="grupo" className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => <div key={p.id} className="grid"><ProductCard p={p} /></div>)}
        </Revelar>
      ) : (
        <div className="card mt-6 px-6 py-14 text-center">
          <p className="text-lg text-cream">{term ? `No encontramos productos para “${term}”.` : "Todavía no hay productos en esta sección."}</p>
          <Link href="/personaliza" className="btn-gold mt-6 px-7">Cuéntanos qué necesitas</Link>
        </div>
      )}
    </div>
    </>
  );
}
