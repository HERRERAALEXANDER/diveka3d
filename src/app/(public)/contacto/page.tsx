import type { Metadata } from "next";
import { PageHero } from "@/components/public/PageHero";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/public/Icons";
import { QuoteBlock } from "@/components/public/QuoteBlock";
import { displayPhone, GENERAL_WHATSAPP_MESSAGE, whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escríbenos por WhatsApp o en redes sociales. DIVEKA Impresiones 3D.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactPage() {
  const { settings } = await getPublicContext();
  const channels = [
    { href: whatsappLink(settings.whatsapp_number, GENERAL_WHATSAPP_MESSAGE), label: "WhatsApp", detail: displayPhone(settings.whatsapp_number), Icon: WhatsAppIcon, track: "whatsapp_click", primary: true },
    settings.instagram_url && { href: settings.instagram_url, label: "Instagram", detail: "@" + (settings.instagram_url.match(/instagram\.com\/([^/?]+)/)?.[1] ?? ""), Icon: InstagramIcon, track: "instagram_click" },
    settings.tiktok_url && { href: settings.tiktok_url, label: "TikTok", detail: "@" + (settings.tiktok_url.match(/tiktok\.com\/@?([^/?]+)/)?.[1] ?? ""), Icon: TikTokIcon, track: "tiktok_click" },
    settings.facebook_url && { href: settings.facebook_url, label: "Facebook", detail: "Síguenos", Icon: FacebookIcon, track: undefined },
  ].filter(Boolean) as { href: string; label: string; detail: string; Icon: typeof WhatsAppIcon; track?: string; primary?: boolean }[];

  return (
    <>
    <PageHero eyebrow="Contacto" title={<>Hablemos de tu idea</>}>
      <p>La forma más rápida de comunicarte con nosotros es WhatsApp.</p>
    </PageHero>
    <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[20rem_1fr]">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          {channels.map((c) => (
            <li key={c.label}>
              <a href={c.href} target="_blank" rel="noopener noreferrer" data-track={c.track} className={`card card-hover lux lux-tilt flex h-full items-center gap-4 p-5 ${c.primary ? "border-gold/60" : ""}`}>
                <span className={`flex h-12 w-12 shrink-0 ficha items-center justify-center ${c.primary ? "text-[#2bd46c]" : "text-gold"}`}><c.Icon className="h-6 w-6" /></span>
                <span className="min-w-0">
                  <span className="block font-semibold">{c.label}</span>
                  <span className={`dato block ${c.primary ? "text-lg font-semibold text-gold-soft" : "text-sm text-cream/85"}`}>{c.detail}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {settings.contact_email && (
          <p className="mt-6 text-sm text-muted">
            Correo: <a href={`mailto:${settings.contact_email}`} className="text-gold-soft underline">{settings.contact_email}</a>
          </p>
        )}
        {settings.city && <p className="sello mt-6 text-xs">{settings.city}</p>}
      </div>
      <section className="placa p-5 sm:p-8" aria-labelledby="t-formulario">
        <h2 id="t-formulario" className="font-display mb-2 text-2xl sm:text-3xl">¿Ya sabes lo que quieres?</h2>
        <p className="mb-6 text-muted">Envíanos los detalles y fotos de referencia con el formulario.</p>
        <QuoteBlock />
      </section>
    </div>
    </>
  );
}
