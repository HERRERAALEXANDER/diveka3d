"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = { ok?: boolean; message?: string; fields?: Record<string, string> };

export function SubmitButton({ children, className = "btn-gold", pendingText = "Guardando…", confirm, value }: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
  confirm?: string;
  /** Con varios botones en un formulario: llega al servidor como "accion". */
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      {...(value ? { name: "accion", value } : {})}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl border p-3 text-sm ${state.ok ? "border-ok/40 bg-ok/10 text-ok" : "border-danger/50 bg-danger/10 text-danger"}`}
    >
      {state.message}
    </p>
  );
}

export function FieldError({ state, name }: { state: ActionState; name: string }) {
  const msg = state.fields?.[name];
  return msg ? <p className="field-error" role="alert">{msg}</p> : null;
}

export function CopyButton({ text, label = "Copiar texto", className = "btn-outline btn-sm" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
      }}
    >
      {done ? "¡Copiado!" : label}
    </button>
  );
}
