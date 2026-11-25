/** Encabezado limpio para las páginas internas (catálogo, trabajos, contacto…). */
export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="cama border-b border-line">
      <div className="container-page py-12 sm:py-16">
        <p className="sello rise text-xs">{eyebrow}</p>
        <h1 className="font-display rise rise-1 mt-4 max-w-4xl text-4xl leading-[1.02] sm:text-6xl">{title}</h1>
        {children && <div className="rise rise-2 mt-4 max-w-2xl text-lg text-cream/85">{children}</div>}
      </div>
    </section>
  );
}
