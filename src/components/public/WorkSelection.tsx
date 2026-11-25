"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";

/**
 * "MI SELECCIÓN" DE TRABAJOS: el visitante marca varios trabajos que le gustan y los envía
 * juntos en UNA sola solicitud de cotización (sin duplicados). Se guarda solo en su navegador.
 */
export type SelectedWork = { slug: string; title: string };
const KEY = "diveka:seleccion";
const EVENT = "diveka-seleccion";
export const MAX_SELECTION = 10;

function read(): SelectedWork[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x?.slug === "string" && typeof x?.title === "string").slice(0, MAX_SELECTION) : [];
  } catch {
    return [];
  }
}
let cache: { raw: string | null; value: SelectedWork[] } = { raw: null, value: [] };
function snapshot() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
  if (raw !== cache.raw) cache = { raw, value: read() };
  return cache.value;
}
const EMPTY: SelectedWork[] = [];
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
function write(list: SelectedWork[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_SELECTION)));
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSelection() {
  const list = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  return {
    list,
    has: (slug: string) => list.some((w) => w.slug === slug),
    toggle: (w: SelectedWork) => write(list.some((x) => x.slug === w.slug) ? list.filter((x) => x.slug !== w.slug) : [...list, w]),
    remove: (slug: string) => write(list.filter((x) => x.slug !== slug)),
    clear: () => write([]),
  };
}

/** Botón para agregar o quitar un trabajo de "Mi selección". */
export function SelectButton({ slug, title, compact = false }: { slug: string; title: string; compact?: boolean }) {
  const sel = useSelection();
  const on = sel.has(slug);
  const full = !on && sel.list.length >= MAX_SELECTION;
  return (
    <button
      type="button"
      onClick={() => sel.toggle({ slug, title })}
      disabled={full}
      aria-pressed={on}
      title={full ? `Máximo ${MAX_SELECTION} trabajos` : undefined}
      className={`btn-sm ${on ? "btn-gold" : "btn-outline"} ${compact ? "px-3" : ""}`}
    >
      {on ? "✓ En mi selección" : "+ Agregar a mi selección"}
    </button>
  );
}

/** Barra flotante que aparece cuando hay trabajos seleccionados. */
export function SelectionBar() {
  const sel = useSelection();
  if (!sel.list.length) return null;
  return (
    <div className="fixed inset-x-0 bottom-[4.75rem] z-40 px-4 sm:bottom-24" role="region" aria-label="Mi selección de trabajos">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-gold/50 bg-surface px-4 py-3 text-sm text-cream shadow-2xl shadow-black/60">
        <span>
          <strong className="text-gold">{sel.list.length}</strong> trabajo{sel.list.length === 1 ? "" : "s"} en tu selección
        </span>
        <span className="flex gap-2">
          <button type="button" onClick={sel.clear} className="btn-sm rounded-full px-3 text-cream hover:text-gold-soft">Vaciar</button>
          <Link href="/personaliza?seleccion=1" className="btn-gold btn-sm">Cotizar mi selección</Link>
        </span>
      </div>
    </div>
  );
}

/** En el formulario: muestra la selección y la envía como referencia. */
export function SelectionInField() {
  const sel = useSelection();
  if (!sel.list.length) return null;
  return (
    <div className="card border-gold/40 p-4 text-sm sm:col-span-2">
      <p className="font-semibold">Trabajos de referencia ({sel.list.length})</p>
      <p className="hint">Los incluimos en tu solicitud para cotizarte algo parecido.</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {sel.list.map((w) => (
          <li key={w.slug} className="flex items-center gap-1 rounded-full border border-line bg-surface-2 py-1 pr-1 pl-3">
            {w.title}
            <button type="button" onClick={() => sel.remove(w.slug)} className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10" aria-label={`Quitar ${w.title}`}>✕</button>
          </li>
        ))}
      </ul>
      <input type="hidden" name="ref_works" value={sel.list.map((w) => w.slug).join(",")} />
    </div>
  );
}
