import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { WorkBadge } from "@/components/public/Cards";
import { Gallery } from "@/components/public/Gallery";
import { SelectButton } from "@/components/public/WorkSelection";
import { Protegido } from "@/components/public/Protegido";
import { WhatsAppIcon } from "@/components/public/Icons";
import { whatsappLink, workWhatsappMessage } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { getPublishedWork } from "@/lib/services/works";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await getPublishedWork((await params).slug);
  if (!w) return { title: "Trabajo no encontrado" };
  return {
    title: w.title,
    description: w.description?.slice(0, 160) ?? `Trabajo realizado por DIVEKA Impresiones 3D: ${w.title}`,
    alternates: { canonical: `/trabajos/${w.slug}` },
    openGraph: { images: w.images[0] ? [{ url: w.images[0].url_lg }] : undefined },
  };
}

export default async function WorkPage({ params }: Props) {
  const w = await getPublishedWork((await params).slug);
  if (!w) notFound();
  const { settings } = await getPublicContext();
  return (
    <div className="container-page py-10">
      <nav className="mb-6 text-sm text-muted" aria-label="Ruta">
        <Link href="/trabajos" className="hover:text-gold-soft">Nuestros trabajos</Link>
      </nav>
      <div className="grid gap-10 md:grid-cols-2">
        {w.images.length ? <Protegido nombre="galería" respaldo={<Photo src={w.images[0].url_sm} alt={w.title} />}><Gallery images={w.images} title={w.title} /></Protegido> : <div className="card overflow-hidden"><Photo src={null} alt={w.title} /></div>}
        <div className="space-y-6">
          <div className="space-y-3">
            <WorkBadge />
            <h1 className="font-display text-4xl leading-[1.08] break-words hyphens-auto xl:text-5xl">{w.title}</h1>
            <p className="text-sm text-muted">Ejemplo de portafolio: una pieza que ya realizamos.</p>
          </div>
          {w.description && <p className="whitespace-pre-line text-cream/90">{w.description}</p>}
          {w.linkedProduct && (
            <div className="card border-gold/40 p-5">
              <p className="text-sm text-cream/85">Este trabajo está disponible como producto:</p>
              <Link href={`/catalogo/${w.linkedProduct.slug}`} className="mt-1 inline-block font-semibold text-gold-soft underline">
                {w.linkedProduct.name}
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/personaliza?trabajo=${w.slug}`} className="btn-gold px-7">Quiero algo parecido</Link>
            <a
              href={whatsappLink(settings.whatsapp_number, workWhatsappMessage(w.title))}
              target="_blank"
              rel="noopener noreferrer"
              data-track="whatsapp_click"
              className="btn btn-wa"
            >
              <WhatsAppIcon className="h-4 w-4" /> Preguntar por WhatsApp
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <SelectButton slug={w.slug} title={w.title} />
            ¿Te gustan varios? Agrégalos y cotízalos juntos.
          </div>
        </div>
      </div>
    </div>
  );
}
