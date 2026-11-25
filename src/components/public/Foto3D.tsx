"use client";
import { useMotionTemplate, useReducedMotion, useSpring, useTransform } from "framer-motion";
import * as m from "framer-motion/m";

const MUELLE = { stiffness: 140, damping: 24, mass: 0.6 }; // sin rebote: se siente mecánico

/** Foto con profundidad: la placa se inclina, la imagen se desplaza por detrás y un brillo de estudio sigue al cursor. Solo con ratón. */
export function Foto3D({ children, className = "", fuerza = 5 }: { children: React.ReactNode; className?: string; fuerza?: number }) {
  const quieto = useReducedMotion();
  const x = useSpring(0.5, MUELLE);
  const y = useSpring(0.5, MUELLE);
  const cerca = useSpring(0, MUELLE);
  const rotateY = useTransform(x, [0, 1], [-fuerza, fuerza]);
  const rotateX = useTransform(y, [0, 1], [fuerza, -fuerza]);
  const px = useTransform(x, [0, 1], ["1.4%", "-1.4%"]);
  const py = useTransform(y, [0, 1], ["1.4%", "-1.4%"]);
  const scale = useTransform(cerca, [0, 1], [1, 1.045]);
  const gx = useTransform(x, [0, 1], ["0%", "100%"]);
  const gy = useTransform(y, [0, 1], ["0%", "100%"]);
  const brillo = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(243 229 171 / 0.2), transparent 55%)`;
  return (
    <div
      className={`foto3d ${className}`}
      onPointerMove={(e) => {
        if (quieto || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width);
        y.set((e.clientY - r.top) / r.height);
        cerca.set(1);
      }}
      onPointerLeave={() => {
        x.set(0.5);
        y.set(0.5);
        cerca.set(0);
      }}
    >
      <m.div className="foto3d-placa" style={{ rotateX, rotateY }}>
        <m.div className="h-full" style={{ x: px, y: py, scale }}>
          {children}
        </m.div>
        <m.span aria-hidden className="foto3d-brillo" style={{ background: brillo, opacity: cerca }} />
      </m.div>
    </div>
  );
}
