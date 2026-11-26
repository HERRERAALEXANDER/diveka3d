import type { Viewport } from "next";
import Link from "next/link";
import { fuentesTienda } from "@/app/fonts";
import { Logo } from "@/components/Logo";
import { Destello } from "@/components/public/Destello";
import { InstagramIcon, TikTokIcon, FacebookIcon, WhatsAppIcon } from "@/components/public/Icons";
import { MobileMenu } from "@/components/public/MobileMenu";
import { Movimiento } from "@/components/public/Movimiento";
import { NavLinks } from "@/components/public/NavLinks";
import { Protegido } from "@/components/public/Protegido";
import { Tracker } from "@/components/public/Tracker";
import { SelectionBar } from "@/components/public/WorkSelection";
import { displayPhone, GENERAL_WHATSAPP_MESSAGE, whatsappLink } from "@/lib/links";
import { CREADOR_WEB } from "@/lib/legal";
import { getPublicContext } from "@/lib/public-context";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#07080a" };

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/personaliza", label: "Personaliza tu idea" },
  { href: "/trabajos", label: "Nuestros trabajos" },
  { href: "/contacto", label: "Contacto" },
];

const LEGAL = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Privacidad y tratamiento de datos" },
  { href: "/cookies", label: "Política de cookies" },
  { href: "/reembolsos", label: "Política de reembolsos" },
];

export default async function PublicLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  const { settings, isLocal } = await getPublicContext();
  const wa = whatsappLink(settings.whatsapp_number, GENERAL_WHATSAPP_MESSAGE);
  return (
    <Movimiento>
    <div className={`tienda flex min-h-dvh flex-col ${fuentesTienda}`}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-[var(--text-on-gold)]">
        Saltar al contenido
      </a>
      {isLocal && (
        <div className="bg-gold-deep/30 px-4 py-1.5 text-center text-xs text-gold-soft">
          Modo de desarrollo local — esta web aún no está publicada en Internet.
        </div>
      )}
      <header className="cabecera sticky top-0 z-40 border-b border-line bg-ink pt-[env(safe-area-inset-top)]" style={{ viewTransitionName: "cabecera" }}>
        <div className="container-page relative flex h-[4.5rem] items-center justify-between gap-4 sm:h-20">
          {/* Centrado sobre la frase de la portada (mismo ancho), sin empujar el menú. */}
          <div className="w-0 md:w-auto xl:w-0">
            <div className="pointer-events-none flex w-[min(100vw-2rem,21rem)] justify-center sm:w-[24.5rem] md:w-auto xl:w-[24.5rem]">
              <Link href="/" aria-label="DIVEKA Impresiones 3D, ir al inicio" translate="no" className="pointer-events-auto shrink-0">
                <Logo className="h-11 sm:h-[3.75rem]" />
              </Link>
            </div>
          </div>
          <nav className="hidden items-center lg:gap-1 md:flex" aria-label="Menú principal">
            <NavLinks links={LINKS.filter((l) => l.href !== "/personaliza")} />
            <Link href="/personaliza" className="btn-gold btn-sm mt-1 ml-3 min-h-11 px-5 text-sm">Personaliza tu idea</Link>
          </nav>
          <MobileMenu links={LINKS.filter((l) => l.href !== "/personaliza")} />
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="flex-1 scroll-mt-24 outline-none">
        {children}
      </main>

      <footer className="pie franja pb-24 sm:pb-0">
        <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo variante="completo" className="h-40" />
            <p className="sello text-sm">{settings.slogan}</p>
            {settings.about && <p className="text-sm text-cream">{settings.about}</p>}
          </div>
          <nav aria-label="Pie de página">
            <p className="eyebrow mb-3">Navegación</p>
            <ul className="space-y-2">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-8 items-center text-cream transition-colors hover:text-gold-soft">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Legal">
            <p className="eyebrow mb-3">Legal</p>
            <ul className="space-y-2">
              {LEGAL.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-8 items-center text-cream transition-colors hover:text-gold-soft">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="eyebrow mb-3">Contacto</p>
            <ul className="space-y-3 text-cream">
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="inline-flex items-center gap-2 transition-colors hover:text-gold-soft">
                  <WhatsAppIcon /> {displayPhone(settings.whatsapp_number)}
                </a>
              </li>
              {settings.instagram_url && (
                <li>
                  <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" data-track="instagram_click" className="inline-flex items-center gap-2 transition-colors hover:text-gold-soft">
                    <InstagramIcon /> Instagram
                  </a>
                </li>
              )}
              {settings.tiktok_url && (
                <li>
                  <a href={settings.tiktok_url} target="_blank" rel="noopener noreferrer" data-track="tiktok_click" className="inline-flex items-center gap-2 transition-colors hover:text-gold-soft">
                    <TikTokIcon /> TikTok
                  </a>
                </li>
              )}
              {settings.facebook_url && (
                <li>
                  <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition-colors hover:text-gold-soft">
                    <FacebookIcon /> Facebook
                  </a>
                </li>
              )}
              {settings.city && <li>{settings.city}</li>}
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <p className="container-page flex flex-wrap justify-center gap-x-6 gap-y-2 py-5 text-center text-sm text-cream sm:justify-between sm:pr-28 min-[90rem]:pr-6">
            <span>© {new Date().getFullYear()} {settings.business_name}</span>
            <span>Sitio web creado por <a href={`mailto:${CREADOR_WEB}`} className="text-gold-soft underline underline-offset-4">{CREADOR_WEB}</a></span>
          </p>
        </div>
      </footer>

      {/* Botón FIJO de cotización: visible en todo momento (barra abajo en celular, botón flotante en computadora). */}
      <div className="flotante-wa fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:border-0 sm:bg-transparent sm:p-0" style={{ viewTransitionName: "boton-wa" }}>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          data-track="whatsapp_click"
          aria-label="Solicitar cotización por WhatsApp"
          className="btn btn-wa group w-full sm:w-auto sm:gap-0 sm:px-4"
        >
          <WhatsAppIcon className="h-5 w-5 sm:h-6 sm:w-6" />
          {/* En computadora se abre al pasar el cursor o con el teclado, para no tapar precios ni textos. */}
          <span className="wa-corto hidden">WhatsApp</span>
          <span className="wa-largo sm:max-w-0 sm:overflow-hidden sm:opacity-0 sm:transition-[max-width,opacity] sm:duration-300 sm:group-hover:max-w-80 sm:group-hover:pl-2 sm:group-hover:opacity-100 sm:group-focus-visible:max-w-80 sm:group-focus-visible:pl-2 sm:group-focus-visible:opacity-100">Solicitar cotización por WhatsApp</span>
        </a>
      </div>
      <Protegido nombre="selección" respaldo={null}><SelectionBar /></Protegido>
      <Protegido nombre="ventana de cotización" respaldo={null}>{modal}</Protegido>
      <Destello />
      <Tracker />
    </div>
    </Movimiento>
  );
}
