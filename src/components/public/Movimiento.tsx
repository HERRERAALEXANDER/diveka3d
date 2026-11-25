"use client";
import { domAnimation, LazyMotion, MotionConfig } from "framer-motion";

/** Curva única de toda la tienda: arranca rápido y se asienta sin rebote. */
export const SALE = [0.16, 1, 0.3, 1] as const;

/** Motor de animación de la web pública. Respeta "reducir movimiento" y carga solo lo necesario. */
export function Movimiento({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: SALE }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
