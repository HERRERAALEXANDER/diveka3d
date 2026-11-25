/// <reference types="react/experimental" />
import { ViewTransition } from "react";
import Link from "next/link";
import { Cine } from "@/components/public/Cine";
import { Foto3D } from "@/components/public/Foto3D";
import { Photo } from "@/components/Photo";
import { SelectButton } from "@/components/public/WorkSelection";
import { AVAILABILITY_LABEL } from "@/lib/domain/labels";
import type { Product, Work } from "@/lib/domain/types";
import { formatMoney } from "@/lib/links";
import type { MediaView } from "@/lib/services/media";

/** Distintivo de PRODUCTO DISPONIBLE (DIVEKA autoriza ofrecerlo). */
export function ProductBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-gold/40 bg-ink px-2.5 py-1 text-xs font-semibold text-gold-soft">
      Producto disponible
    </span>
  );
}

/** Distintivo de TRABAJO REALIZADO (ejemplo de portafolio, no es una oferta). */
export function WorkBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-gold/50 bg-ink px-2.5 py-1 text-xs font-semibold text-gold-soft">
      Trabajo realizado
    </span>
  );
}

export function ProductCard({ p }: { p: Product & { cover: MediaView | null } }) {
  const price = formatMoney(p.price);
  return (
    <article className="card card-hover lux group flex flex-col overflow-hidden">
      <Link href={`/catalogo/${p.slug}`} className="relative block" tabIndex={-1} aria-hidden>
        <Cine efecto="expande">
          <Foto3D fuerza={4}>
            <div data-capa>
              <ViewTransition name={`foto-${p.slug}`} share="morfo" default="none">
                <Photo src={p.cover?.url_sm} alt="" />
              </ViewTransition>
            </div>
          </Foto3D>
        </Cine>
        <span className="absolute top-3 left-3">
          <ProductBadge />
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-semibold leading-snug">
          <Link href={`/catalogo/${p.slug}`} className="transition-colors hover:text-gold-soft">
            {p.name}
          </Link>
        </h3>
        {p.short_description && <p className="line-clamp-2 text-sm text-muted">{p.short_description}</p>}
        <p className="text-xs text-muted">{AVAILABILITY_LABEL[p.availability]}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
          <span className="min-w-0">
            <span className="block text-xs text-muted">Precio</span>
            <span className="dato text-xl font-semibold text-gold-soft">
              {price ?? "A cotizar"}
              {price && p.price_note && <span className="ml-1 font-sans text-xs text-muted">{p.price_note.toLowerCase()}</span>}
            </span>
          </span>
          <Link href={`/personaliza?producto=${p.id}`} className="btn-gold btn-sm shrink-0">
            Solicitar cotización
          </Link>
        </div>
      </div>
    </article>
  );
}

export function WorkCard({ w }: { w: Work & { cover: MediaView | null } }) {
  return (
    <article className="card card-hover lux group overflow-hidden">
      <Link href={`/trabajos/${w.slug}`} className="relative block overflow-hidden" tabIndex={-1} aria-hidden>
        <Cine efecto="parallax"><Foto3D fuerza={4}><div data-capa><Photo src={w.cover?.url_sm} alt="" ratio="aspect-[4/5]" /></div></Foto3D></Cine>
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
        <span className="absolute top-3 left-3">
          <WorkBadge />
        </span>
        <span className="absolute inset-x-0 bottom-0 p-5">
          <span className="block text-lg font-semibold leading-snug text-cream">{w.title}</span>
        </span>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h3 className="sr-only">{w.title}</h3>
        <SelectButton slug={w.slug} title={w.title} compact />
        <Link href={`/personaliza?trabajo=${w.slug}`} className="btn-gold btn-sm shrink-0">
          Quiero algo parecido
        </Link>
      </div>
    </article>
  );
}
