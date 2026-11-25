"use client";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SALE } from "./Movimiento";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  // Se recuerda en qué página se abrió: al cambiar de página queda cerrado solo.
  const path = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <div className="md:hidden">
      <button
        type="button"
        className="btn-ghost min-w-11 px-2.5"
        aria-expanded={open}
        aria-controls="menu-movil"
        onClick={() => setOpenAt(open ? null : path)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        <span className="sr-only">{open ? "Cerrar menú" : "Abrir menú"}</span>
      </button>
      <AnimatePresence>
      {open && (
        <m.nav
          id="menu-movil"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.3, ease: SALE }}
          className="absolute inset-x-0 top-full z-50 h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain bg-ink px-4 pb-6" aria-label="Menú principal">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={path === l.href ? "page" : undefined}
                  className={`font-display block border-b border-line py-5 text-2xl ${path === l.href ? "text-gold-soft" : "text-cream"}`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/personaliza" className="btn-gold mt-5 w-full">
            Personaliza tu idea
          </Link>
        </m.nav>
      )}
      </AnimatePresence>
    </div>
  );
}
