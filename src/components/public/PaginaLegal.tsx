import Link from "next/link";
import { PageHero } from "@/components/public/PageHero";
import { faltantesLegales } from "@/lib/legal";

const DOCS = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
  { href: "/cookies", label: "Política de cookies" },
  { href: "/reembolsos", label: "Política de reembolsos" },
];

/** Documento legal: mismo formato para las cuatro políticas. */
export function PaginaLegal({ titulo, version, actual, children }: { titulo: string; version: string; actual: string; children: React.ReactNode }) {
  const faltan = faltantesLegales();
  return (
    <>
      <PageHero eyebrow="Legal" title={titulo}>
        <p>Versión vigente desde el <span className="dato">{version}</span>.</p>
      </PageHero>
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[15rem_1fr]">
        <nav aria-label="Documentos legales" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="space-y-1">
            {DOCS.map((d) => (
              <li key={d.href}>
                <Link href={d.href} aria-current={d.href === actual ? "page" : undefined} className={`inline-flex min-h-11 items-center font-medium transition-colors hover:text-gold-soft ${d.href === actual ? "text-gold-soft" : "text-cream"}`}>
                  {d.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-[70ch]">
          {faltan.length > 0 && (
            <div className="mb-8 rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm text-gold-soft" role="note">
              Borrador. Antes de publicar la web falta completar: {faltan.join(", ")}.
            </div>
          )}
          <div className="legal">{children}</div>
        </div>
      </div>
    </>
  );
}
