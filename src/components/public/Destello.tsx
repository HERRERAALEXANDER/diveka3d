"use client";
import { useEffect } from "react";

/** Luz dorada que sigue al cursor e inclinación leve en las ".lux-tilt", dentro de ".lux". Solo con ratón y sin "reducir movimiento". */
export function Destello() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let current: HTMLElement | null = null;
    let raf = 0;
    const leave = () => {
      current?.removeAttribute("data-activo");
      current?.style.removeProperty("--rx");
      current?.style.removeProperty("--ry");
      current = null;
    };
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = (e.target as Element | null)?.closest?.<HTMLElement>(".lux") ?? null;
        if (el !== current) leave();
        if (!el) return;
        current = el;
        const r = el.getBoundingClientRect();
        const [x, y] = [e.clientX - r.left, e.clientY - r.top];
        const max = Math.min(4, 1800 / r.width);
        el.dataset.activo = "";
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        if (!el.classList.contains("lux-tilt")) return;
        el.style.setProperty("--rx", `${((0.5 - y / r.height) * max).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((x / r.width - 0.5) * max).toFixed(2)}deg`);
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return null;
}
