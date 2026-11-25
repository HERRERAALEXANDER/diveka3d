import completo from "@/assets/marca/completo.webp";
import emblema from "@/assets/marca/emblema.webp";
import horizontal from "@/assets/marca/horizontal.webp";

const VARIANTES = { horizontal, completo, emblema };

/** Logo dorado de DIVEKA. En tabletas la versión horizontal deja solo la D: el menú no cabe al lado. */
export function Logo({ variante = "horizontal", className }: { variante?: keyof typeof VARIANTES; className: string }) {
  const img = VARIANTES[variante];
  return (
    <picture translate="no" className="block">
      {variante === "horizontal" && <source media="(min-width: 48rem) and (max-width: 63.99rem)" srcSet={emblema.src} width={emblema.width} height={emblema.height} />}
      <img src={img.src} width={img.width} height={img.height} alt="DIVEKA Impresiones 3D" loading={variante === "completo" ? "lazy" : "eager"} className={`${className} w-auto max-w-none text-cream`} />
    </picture>
  );
}
