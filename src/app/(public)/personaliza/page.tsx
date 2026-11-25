import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { QuoteBlock } from "@/components/public/QuoteBlock";
import { WhatsAppIcon } from "@/components/public/Icons";
import { GENERAL_WHATSAPP_MESSAGE, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";

export const metadata: Metadata = {
  title: "Personaliza tu idea",
  description: "Solicita tu diseño personalizado en impresión 3D. Cuéntanos tu idea y te cotizamos.",
  alternates: { canonical: "/personaliza" },
};

export default async function CustomizePage({ searchParams }: { searchParams: Promise<{ producto?: string; trabajo?: string }> }) {
  const refs = await searchParams;
  const { settings } = await getPublicContext();
  return (
    <>
    <PageHero eyebrow="Personaliza tu idea" title={<>Solicita tu diseño personalizado</>}>
      <p>Cuéntanos qué necesitas. Mientras más detalles nos des, más precisa será la cotización.</p>
    </PageHero>
    <div className="container-page grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="card p-5 sm:p-8">
          <QuoteBlock {...refs} />
        </div>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="placa p-6">
          <h2 className="font-display text-xl">¿Prefieres conversar?</h2>
          <p className="mt-2 text-sm text-muted">Escríbenos directamente y te ayudamos a definir tu idea.</p>
          <a href={whatsappLink(settings.whatsapp_number, GENERAL_WHATSAPP_MESSAGE)} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn btn-wa mt-4 w-full">
            <WhatsAppIcon className="h-4 w-4" /> WhatsApp
          </a>
        </div>
        <div className="card p-6 text-sm text-muted">
          <h2 className="mb-2 font-semibold text-cream">Qué pasa después</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Recibes un código de solicitud.</li>
            <li>Revisamos tu idea.</li>
            <li>Te enviamos la cotización.</li>
            <li>Si la apruebas, empezamos tu pedido.</li>
          </ol>
          {settings.response_note && <p className="mt-3">{settings.response_note}</p>}
        </div>
      </aside>
    </div>
    </>
  );
}
