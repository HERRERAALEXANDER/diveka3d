"use client";
import { animate } from "framer-motion/dom";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Ventana de cotización: aparece al tocar "Personaliza tu idea" sin salir de la página.
 * La dirección sigue siendo /personaliza, así que al recargar o compartir se abre la página completa.
 */
export function QuoteModal({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const open = usePathname() === "/personaliza";
  const ref = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    if (!open) return;
    dirty.current = false;
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, [open]);

  if (!open) return null;

  const cerrar = () => {
    const d = ref.current;
    if (!d) return;
    setAviso(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return d.close();
    animate(d, { opacity: 0, transform: "translateY(14px)" }, { duration: 0.18, ease: "easeOut" }).then(() => d.close());
  };
  const intentarCerrar = () => (dirty.current && ref.current?.querySelector("form") ? setAviso(true) : cerrar());

  return (
    <dialog
      ref={ref}
      className="ventana"
      aria-labelledby="t-ventana"
      onInput={() => (dirty.current = true)}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        intentarCerrar();
      }}
      onClose={(e) => e.target === e.currentTarget && router.back()}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-[#14171e] px-5 py-4 sm:px-8">
        <h2 id="t-ventana" className="font-display text-xl sm:text-2xl">Personaliza tu idea</h2>
        <button type="button" onClick={intentarCerrar} aria-label="Cerrar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line text-gold-soft transition-colors hover:border-gold hover:bg-gold/10">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <AnimatePresence>
        {aviso && (
          <m.div
            role="alertdialog"
            aria-label="Aún no envías tu solicitud"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22 }}
            className="sticky top-[4.75rem] z-10 flex flex-col gap-3 border-b border-gold/50 bg-[#1b1810] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8"
          >
            <p className="text-sm text-cream">Aún no envías tu solicitud. ¿Quieres cerrar y perder lo que escribiste?</p>
            <span className="flex shrink-0 gap-3">
              <button type="button" autoFocus onClick={() => setAviso(false)} className="btn-gold btn-sm min-h-11">Seguir escribiendo</button>
              <button type="button" onClick={cerrar} className="btn-outline btn-sm min-h-11">Cerrar</button>
            </span>
          </m.div>
        )}
      </AnimatePresence>
      <div className="p-5 sm:p-8">{children}</div>
    </dialog>
  );
}
