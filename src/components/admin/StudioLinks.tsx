"use client";
import { useActionState, useEffect, useState } from "react";
import { saveStudioLinksAction } from "@/app/admin/(panel)/studio/actions";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

type Tool = { key: string; name: string; hint: string };

/** Los 5 accesos de DIVEKA Studio: copiar o abrir el enlace de cada herramienta, y editarlo si cambia. */
export function StudioLinks({ tools, links }: { tools: Tool[]; links: Record<string, string> }) {
  const [state, action] = useActionState<ActionState, FormData>(saveStudioLinksAction, {});
  const [editing, setEditing] = useState(Object.keys(links).length === 0);
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (state.ok) setEditing(false);
  }, [state]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy(key: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(key);
  }

  return (
    <div className="space-y-5">
      <FormMessage state={state} />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tools.map((t, i) => {
          const url = links[t.key];
          return (
            <li key={t.key} className="card flex flex-col p-5">
              <span className="text-xs font-bold tracking-wider text-gold uppercase">Herramienta {i + 1}</span>
              <h2 className="mt-1 text-lg font-bold text-white">{t.name}</h2>
              <p className="mt-1 text-sm text-muted">{t.hint}</p>
              <p className="mt-3 truncate text-xs text-muted" title={url}>{url ?? "Sin enlace todavía"}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <button type="button" className="btn-gold btn-sm" disabled={!url} onClick={() => url && copy(t.key, url)} aria-live="polite">
                  {copied === t.key ? "✓ Copiado" : "Copiar enlace"}
                </button>
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">Abrir ↗</a>
                ) : (
                  <button type="button" className="btn-outline btn-sm" onClick={() => setEditing(true)}>Agregar enlace</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {editing ? (
        <form action={action} className="card space-y-4 p-5" noValidate>
          <h2>Editar enlaces</h2>
          <p className="hint">Pega la dirección completa de cada herramienta (empieza con https://). Deja vacía la que no uses.</p>
          {tools.map((t) => (
            <div key={t.key}>
              <label htmlFor={`l-${t.key}`} className="label">{t.name}</label>
              <input id={`l-${t.key}`} name={t.key} type="url" inputMode="url" defaultValue={links[t.key] ?? ""} placeholder="https://…" spellCheck={false} autoComplete="off" className="input" />
              <FieldError state={state} name={t.key} />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <SubmitButton>Guardar enlaces</SubmitButton>
            {Object.keys(links).length > 0 && <button type="button" className="btn-outline" onClick={() => setEditing(false)}>Cancelar</button>}
          </div>
        </form>
      ) : (
        <button type="button" className="btn-outline btn-sm" onClick={() => setEditing(true)}>Editar enlaces</button>
      )}
    </div>
  );
}
