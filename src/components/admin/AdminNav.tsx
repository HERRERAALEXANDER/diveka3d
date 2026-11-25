"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

/** Íconos simples (trazos) para cada sección del panel. */
const ICON: Record<string, React.ReactNode> = {
  "/admin": <path d="M4 13h6V4H4zm10 7h6v-9h-6zM4 20h6v-4H4zm10-13h6V4h-6z" />,
  "/admin/cotizaciones": <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  "/admin/pedidos": <path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10" />,
  "/admin/productos": <path d="M4 7h16l-1.5 12h-13zM9 7V5a3 3 0 0 1 6 0v2" />,
  "/admin/trabajos": <path d="M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9h.01" />,
  "/admin/studio": <path d="M12 3l2.2 5.2L20 9l-4.3 3.8L17 19l-5-3-5 3 1.3-6.2L4 9l5.8-.8z" />,
  "/admin/configuracion": <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.8H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.8-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.8H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.1z" />,
};

const ITEMS = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/cotizaciones", label: "Cotizaciones" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/productos", label: "Productos" },
  { href: "/admin/trabajos", label: "Trabajos realizados" },
  { href: "/admin/studio", label: "DIVEKA Studio" },
  { href: "/admin/configuracion", label: "Configuración" },
];

export function AdminNav({ newQuotes }: { newQuotes: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <>
      <button type="button" className="btn-outline btn-sm lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen((v) => !v)}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        {open ? "Cerrar" : "Menú"}
      </button>
      <nav
        id="admin-nav"
        aria-label="Panel"
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full z-30 border-b border-line bg-surface p-3 shadow-2xl lg:static lg:block lg:rounded-2xl lg:border lg:p-2 lg:shadow-none`}
      >
        <ul className="flex flex-col gap-1">
          {ITEMS.map((i) => {
            const on = active(i.href);
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  onClick={() => setOpen(false)}
                  aria-current={on ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-medium transition-colors ${
                    on ? "bg-gold text-ink shadow-[0_6px_20px_-8px_rgba(216,174,96,0.7)]" : "text-cream hover:bg-white/8 hover:text-gold-soft"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 ${on ? "text-ink" : "text-gold"}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    {ICON[i.href]}
                  </svg>
                  <span className="flex-1">{i.label}</span>
                  {i.href === "/admin/cotizaciones" && newQuotes > 0 && (
                    <span className={`rounded-full px-2 text-xs font-bold ${on ? "bg-ink text-gold" : "bg-gold text-ink"}`} aria-label={`${newQuotes} nuevas`}>
                      {newQuotes}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
