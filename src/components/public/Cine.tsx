"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { ImgSegura } from "@/components/Photo";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CON_MOVIMIENTO = "(prefers-reduced-motion: no-preference)";
const ESCRITORIO = `${CON_MOVIMIENTO} and (min-width: 48rem)`;

type Efecto = "expande" | "parallax" | "crece" | "portada";

/**
 * Movimiento de cine ligado al desplazamiento (GSAP + ScrollTrigger). Solo usa transform, que no recalcula la página.
 *  - expande:  la foto crece desde el centro mientras su interior se aleja, como un zoom de cámara.
 *  - parallax: la foto se mueve más lento que su marco.
 *  - crece:    la pieza sube y aumenta hasta su tamaño.
 *  - portada:  las capas [data-fondo] de la portada se alejan a distinta velocidad.
 * Sin JavaScript o con "reducir movimiento", todo se ve completo y quieto.
 */
export function Cine({ efecto, className = "", children }: { efecto: Efecto; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(CON_MOVIMIENTO, () => {
        const capa = el.querySelector<HTMLElement>("[data-capa]");
        if (efecto === "portada") {
          // Se mide desde arriba: la portada siempre empieza en su lugar.
          el.querySelectorAll<HTMLElement>("[data-fondo]").forEach((c) =>
            gsap.to(c, { y: Number(c.dataset.fondo), scale: Number(c.dataset.escala ?? 1), ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 } }),
          );
          return;
        }
        if (efecto === "parallax") {
          if (capa) gsap.fromTo(capa, { yPercent: -6, scale: 1.14 }, { yPercent: 6, scale: 1.14, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
          return;
        }
        // Lo que ya está en pantalla al abrir no se encoge de golpe.
        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
        const desde = efecto === "expande" ? { scale: 0.68, y: 70 } : { scale: 0.78, y: 60 };
        const tl = gsap.timeline({ defaults: { ease: "power2.out", duration: 1 }, scrollTrigger: { trigger: el, start: "top 96%", end: "top 24%", scrub: 0.8 } });
        tl.fromTo(el.firstElementChild, { ...desde, transformOrigin: "50% 60%" }, { scale: 1, y: 0 }, 0);
        if (efecto === "expande" && capa) tl.fromTo(capa, { scale: 1.32 }, { scale: 1 }, 0);
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      <div className="h-full">{children}</div>
    </div>
  );
}

/** Escena de cine: una foto real se expande hasta llenar la pantalla mientras se baja. En celular se expande sin fijar la página. */
export function FotoCine({ src, srcSm, alt, titulo }: { src: string; srcSm: string; alt: string; titulo: string }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const s = ref.current;
      if (!s) return;
      const mm = gsap.matchMedia();
      mm.add({ escritorio: ESCRITORIO, movil: `${CON_MOVIMIENTO} and (max-width: 47.99rem)` }, (ctx) => {
        const fijo = !!ctx.conditions?.escritorio;
        const tl = gsap.timeline({
          defaults: { ease: "power1.inOut", duration: 1 },
          scrollTrigger: fijo ? { trigger: s, start: "top top", end: "+=110%", pin: true, scrub: 0.8, anticipatePin: 1 } : { trigger: s, start: "top 90%", end: "top 10%", scrub: 0.6 },
        });
        tl.fromTo(".cine-marco", { scale: fijo ? 0.46 : 0.74 }, { scale: 1 }, 0)
          .fromTo(".cine-foto", { scale: fijo ? 1.7 : 1.3 }, { scale: 1 }, 0)
          .fromTo(".cine-titulo", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.7);
      });
    },
    { scope: ref },
  );
  return (
    <section ref={ref} className="cine" aria-label={titulo}>
      <div className="cine-marco">
        <ImgSegura src={src} srcSet={`${srcSm} 640w, ${src} 1600w`} sizes="100vw" alt={alt} width={1600} height={1600} loading="lazy" decoding="async" className="cine-foto" respaldo={<div className="sin-foto h-full w-full" />} />
        <p className="cine-titulo font-display">{titulo}</p>
      </div>
    </section>
  );
}
