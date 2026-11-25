"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** Búsqueda en vivo del catálogo: actualiza la dirección mientras se escribe. Sin JavaScript, funciona con Enter. */
export function CatalogSearch({ term, category }: { term: string; category?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (q: string) => {
    clearTimeout(timer.current);
    const params = new URLSearchParams();
    if (category) params.set("categoria", category);
    if (q.trim()) params.set("q", q.trim());
    start(() => router.replace(`/catalogo${params.size ? `?${params}` : ""}`, { scroll: false }));
  };

  return (
    <form
      role="search"
      action="/catalogo"
      className="relative sm:max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        go(String(new FormData(e.currentTarget).get("q") ?? ""));
      }}
    >
      {category && <input type="hidden" name="categoria" value={category} />}
      <label htmlFor="q" className="sr-only">Buscar en el catálogo</label>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gold" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </svg>
      <input
        id="q"
        name="q"
        type="search"
        autoComplete="off"
        maxLength={60}
        defaultValue={term}
        placeholder="Buscar producto…"
        className="input min-h-13 pr-30 pl-12"
        onChange={(e) => {
          const q = e.target.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(q), 280);
        }}
      />
      {pending && <span className="dato pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-gold-soft">Buscando…</span>}
    </form>
  );
}
