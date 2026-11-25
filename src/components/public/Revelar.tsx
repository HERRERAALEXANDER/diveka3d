"use client";
import { animate, inView, stagger } from "framer-motion/dom";
import { useEffect, useRef } from "react";
import { SALE } from "./Movimiento";

type Modo = "sube" | "grupo" | "capas";
const OCULTO: Record<Modo, Record<string, string>> = {
  sube: { opacity: "0", transform: "translateY(22px)" },
  grupo: { opacity: "0", transform: "translateY(28px)" },
  capas: { transform: "scaleX(0)" },
};
const VISIBLE: Record<Modo, Record<string, string | number>> = {
  sube: { opacity: 1, transform: "translateY(0px)" },
  grupo: { opacity: 1, transform: "translateY(0px)" },
  capas: { transform: "scaleX(1)" },
};

/**
 * Aparición al bajar por la página. El contenido ya viene visible del servidor: solo se oculta
 * lo que todavía no está en pantalla, así nada queda invisible si algo falla.
 */
export function Revelar({ modo = "sube", as = "div", className, children }: { modo?: Modo; as?: "div" | "ul" | "ol"; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;
    const piezas = (modo === "sube" ? [el] : modo === "capas" ? [...el.querySelectorAll("[data-lista]")] : [...el.children]) as HTMLElement[];
    if (!piezas.length) return;
    const limpiar = () => piezas.forEach((p) => Object.keys(OCULTO[modo]).forEach((k) => p.style.removeProperty(k)));
    piezas.forEach((p) => Object.entries(OCULTO[modo]).forEach(([k, v]) => p.style.setProperty(k, v)));
    let control: ReturnType<typeof animate> | undefined;
    let vivo = true;
    const parar = inView(
      el,
      () => {
        control = animate(piezas, VISIBLE[modo], {
          duration: modo === "capas" ? 0.55 : 0.75,
          ease: SALE,
          delay: piezas.length > 1 ? stagger(modo === "capas" ? 0.06 : 0.08) : 0,
        });
        control.then(() => vivo && limpiar());
      },
      { margin: "0px 0px -10% 0px" },
    );
    return () => {
      vivo = false;
      parar();
      control?.cancel();
      limpiar();
    };
  }, [modo]);
  const Tag = as as "div";
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
