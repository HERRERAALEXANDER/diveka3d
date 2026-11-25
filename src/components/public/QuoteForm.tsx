"use client";
import { AnimatePresence } from "framer-motion";
import * as m from "framer-motion/m";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { submitQuote, type QuoteFormState } from "@/app/(public)/personaliza/actions";
import { MAX_PHOTOS, PhotoPicker, type PickedPhoto } from "./PhotoPicker";
import { SelectionInField } from "./WorkSelection";
import { usePathname } from "next/navigation";
import { CASILLAS, type Documento } from "@/lib/legal";
import { whatsappLink } from "@/lib/links";

function Err({ id, msg }: { id: string; msg?: string }) {
  return (
    <AnimatePresence initial={false}>
      {msg && (
        <m.p key={msg} id={`${id}-error`} className="field-error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.2 }}>
          {msg}
        </m.p>
      )}
    </AnimatePresence>
  );
}

/** Revisión inmediata, con los mismos mensajes del servidor (que siempre vuelve a validar todo). */
const REVISAR: Record<string, (v: string) => string> = {
  name: (v) => (v.length < 2 ? "Escribe tu nombre." : ""),
  phone: (v) => (!v ? "Escribe tu número de teléfono o WhatsApp." : v.replace(/\D/g, "").length < 9 ? "Número no válido. Ejemplo: 0991234567" : ""),
  product_type: (v) => (v ? "" : "Elige el tipo de producto."),
  description: (v) => (v.length < 10 ? "Cuéntanos tu idea con al menos 10 caracteres." : ""),
};
/** Dos casillas separadas, sin marcar por defecto: una por documento. */
const ACEPTAR: Record<string, { doc: Documento; aviso: string }> = {
  accept_terms: { doc: "terminos", aviso: "Debes aceptar los términos y condiciones para enviar la solicitud." },
  accept_privacy: { doc: "privacidad", aviso: "Debes aceptar la política de privacidad para enviar la solicitud." },
};

/** Si se cae la conexión, el aviso aparece en el formulario y no se pierde lo escrito. */
async function enviar(prev: QuoteFormState, fd: FormData): Promise<QuoteFormState> {
  try {
    return await submitQuote(prev, fd);
  } catch (e) {
    console.error("[formulario]", e);
    const values = Object.fromEntries([...fd].filter((x): x is [string, string] => typeof x[1] === "string"));
    return { status: "error", message: "No pudimos confirmar el envío. Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.", fields: {}, values };
  }
}

export function QuoteForm({
  token,
  productTypes,
  defaults,
  notifyNumber,
  today,
}: {
  token: string;
  productTypes: string[];
  defaults: { product_type?: string; product_id?: string; description?: string; productName?: string };
  /** Número que recibe el aviso de cada nueva solicitud. */
  notifyNumber: string;
  today: string;
}) {
  const [state, action, pending] = useActionState<QuoteFormState, FormData>(enviar, { status: "idle" });
  const [preparing, setPreparing] = useState(false);
  const path = usePathname();
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const summaryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // Puede haber dos formularios a la vez (contacto y ventana): cada uno con identificadores propios.
  const uid = useId();
  const v = state.status === "error" ? state.values : {};
  const [local, setLocal] = useState<Record<string, string>>({});
  // Lo revisado en pantalla manda sobre el último aviso del servidor.
  const f: Record<string, string> = { ...(state.status === "error" ? state.fields : {}), ...local };

  // Al enviar: si hay errores, llevar a la primera casilla con error; si salió bien, al mensaje de éxito.
  useEffect(() => {
    if (state.status === "idle") return;
    const first = state.status === "error" ? formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']") : null;
    (first ?? summaryRef.current)?.focus();
  }, [state]);

  if (state.status === "ok") {
    const s = state.summary;
    const lines = [
      `*Nueva solicitud de cotización ${state.code}*`,
      `Nombre: ${s.name}`,
      `Teléfono: ${s.phone}`,
      s.channel && `Prefiere: ${({ whatsapp: "WhatsApp", llamada: "Llamada" } as Record<string, string>)[s.channel] ?? s.channel}`,
      `Producto: ${s.product_type}`,
      `Idea: ${s.description}`,
      s.quantity && `Cantidad: ${s.quantity}`,
      s.desired_date && `Fecha deseada: ${s.desired_date}`,
      s.photos ? `Fotos de referencia: ${s.photos} (están en el panel)` : "",
    ].filter(Boolean);
    const msg = lines.join("\n");
    return (
      <m.div ref={summaryRef} tabIndex={-1} className="card border-gold/50 p-6 text-center sm:p-8" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <svg viewBox="0 0 48 48" className="mx-auto mb-4 h-14 w-14 text-gold-soft" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <m.circle cx="24" cy="24" r="21" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7 }} />
          <m.path d="m15 25 6.5 6.5L34 18" strokeWidth="2.4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.5 }} />
        </svg>
        <p className="eyebrow">Solicitud guardada</p>
        <h2 className="font-display mt-3 text-3xl">¡Gracias, {state.name}!</h2>
        <p className="mt-3 text-cream/85">Tu código de solicitud es:</p>
        <p className="dato mt-2 text-4xl font-semibold text-gold-soft">{state.code}</p>
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-gold/50 bg-gold/10 p-5">
          <p className="font-semibold text-cream">Último paso: envíanos tu solicitud por WhatsApp</p>
          <p className="mt-1 text-sm text-cream/90">Se abre WhatsApp con todos tus datos ya escritos. Solo pulsa <strong>Enviar</strong>.</p>
          <a
            href={whatsappLink(notifyNumber, msg)}
            target="_blank"
            rel="noopener noreferrer"
            data-track="whatsapp_click"
            className="btn btn-wa mt-4 w-full text-base"
          >
            Enviar mi solicitud por WhatsApp
          </a>
        </div>
        <p className="mx-auto mt-5 max-w-md text-sm text-muted">
          Revisaremos tu idea y te responderemos con la cotización. Enviar esta solicitud no es una compra ni un pedido confirmado.
        </p>
        <Link href="/trabajos" className="btn-outline mt-5">Ver nuestros trabajos</Link>
      </m.div>
    );
  }

  const describedBy = (id: string, hint = false) =>
    [hint ? `${uid}${id}-hint` : null, f[id] ? `${uid}${id}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form
      ref={formRef}
      noValidate
      aria-busy={pending}
      onSubmit={(e) => {
        // Si falta algo, se avisa aquí mismo sin gastar un envío ni borrar lo escrito.
        const fd = new FormData(e.currentTarget);
        const errores: Record<string, string> = {};
        for (const [k, revisar] of Object.entries(REVISAR)) errores[k] = revisar(String(fd.get(k) ?? "").trim());
        for (const [k, a] of Object.entries(ACEPTAR)) errores[k] = fd.get(k) ? "" : a.aviso;
        setLocal(errores);
        const primero = Object.keys(errores).find((k) => errores[k]);
        if (!primero) return setLocal({});
        e.preventDefault();
        e.currentTarget.querySelector<HTMLElement>(`[name="${primero}"]`)?.focus();
      }}
      onBlur={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        // Al pasar por una casilla vacía todavía no se reclama; eso se hace al enviar.
        if (REVISAR[t.name] && t.value.trim()) setLocal((l) => ({ ...l, [t.name]: REVISAR[t.name](t.value.trim()) }));
      }}
      onInput={(e) => {
        const t = e.target as HTMLInputElement;
        if (!f[t.name]) return;
        const msg = ACEPTAR[t.name] ? (t.checked ? "" : ACEPTAR[t.name].aviso) : (REVISAR[t.name]?.(t.value.trim()) ?? "");
        setLocal((l) => ({ ...l, [t.name]: msg }));
      }}
      className="space-y-6"
      action={async (fd) => {
        // Las fotos vienen del selector (ya reducidas); así no se pierden si hay un error.
        setPreparing(true);
        fd.delete("photos");
        for (const p of photos.slice(0, MAX_PHOTOS)) fd.append("photos", p.file, p.file.name);
        setPreparing(false);
        startTransition(() => action(fd));
      }}
    >
      <input type="hidden" name="form_token" value={token} />
      <input type="hidden" name="origin" value={path} />
      {defaults.product_id && <input type="hidden" name="product_id" value={defaults.product_id} />}
      {/* Campo trampa para bots: las personas no lo ven */}
      <div className="hidden" aria-hidden>
        <label>
          No llenar <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div ref={summaryRef} tabIndex={-1} className="outline-none empty:hidden">
        {state.status === "error" && (
          <div className="rounded-xl border border-danger/50 bg-danger/10 p-4 text-sm text-danger" role="alert">
            {state.message}
          </div>
        )}
      </div>

      {defaults.productName && (
        <p className="card border-gold/40 p-4 text-sm">
          Cotización para: <strong className="text-gold-soft">{defaults.productName}</strong>
        </p>
      )}

      <p className="text-sm text-muted">Los campos con <span className="text-gold">*</span> son obligatorios.</p>

      <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
        <legend className="sello mb-4 text-xs">Tus datos</legend>
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}name`} className="label">Nombre <span className="text-gold">*</span></label>
          <input id={`${uid}name`} name="name" autoComplete="name" required defaultValue={v.name} className="input" aria-invalid={!!f.name} aria-describedby={describedBy("name")} />
          <Err id={`${uid}name`} msg={f.name} />
        </div>
        <div>
          <label htmlFor={`${uid}phone`} className="label">Teléfono o WhatsApp <span className="text-gold">*</span></label>
          <input id={`${uid}phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="Ej.: 0991234567…" defaultValue={v.phone} className="input" aria-invalid={!!f.phone} aria-describedby={describedBy("phone")} />
          <Err id={`${uid}phone`} msg={f.phone} />
        </div>
        <div>
          <label htmlFor={`${uid}preferred_channel`} className="label">¿Cómo te contactamos? <span className="text-gold">*</span></label>
          <select id={`${uid}preferred_channel`} name="preferred_channel" className="input" defaultValue={v.preferred_channel ?? "whatsapp"} aria-invalid={!!f.preferred_channel}>
            <option value="whatsapp">WhatsApp</option>
            <option value="llamada">Llamada telefónica</option>
          </select>
          <Err id={`${uid}preferred_channel`} msg={f.preferred_channel} />
        </div>
      </fieldset>

      <fieldset className="grid min-w-0 gap-5 sm:grid-cols-2">
        <legend className="sello mb-4 text-xs">Tu idea</legend>
        <SelectionInField />
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}product_type`} className="label">Tipo de producto <span className="text-gold">*</span></label>
          <input id={`${uid}product_type`} name="product_type" list={`${uid}tipos`} autoComplete="off" required defaultValue={v.product_type ?? defaults.product_type} placeholder="Ej.: llavero, figura, trofeo, repuesto…" className="input" aria-invalid={!!f.product_type} aria-describedby={describedBy("product_type")} />
          <datalist id={`${uid}tipos`}>
            {productTypes.map((t) => <option key={t} value={t} />)}
          </datalist>
          <Err id={`${uid}product_type`} msg={f.product_type} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${uid}description`} className="label">Describe tu idea <span className="text-gold">*</span></label>
          <textarea id={`${uid}description`} name="description" rows={5} required maxLength={2000} defaultValue={v.description ?? defaults.description} placeholder="¿Qué quieres que hagamos? Colores, tamaño aproximado, texto o nombre a incluir, para qué es…" className="input" aria-invalid={!!f.description} aria-describedby={describedBy("description")} />
          <Err id={`${uid}description`} msg={f.description} />
        </div>
        <div>
          <label htmlFor={`${uid}quantity`} className="label">Cantidad aproximada <span className="font-normal text-muted">(opcional)</span></label>
          <input id={`${uid}quantity`} name="quantity" type="number" min={1} max={10000} inputMode="numeric" defaultValue={v.quantity} className="input" aria-invalid={!!f.quantity} aria-describedby={describedBy("quantity")} />
          <Err id={`${uid}quantity`} msg={f.quantity} />
        </div>
        <div>
          <label htmlFor={`${uid}desired_date`} className="label">Fecha deseada <span className="font-normal text-muted">(opcional)</span></label>
          <input id={`${uid}desired_date`} name="desired_date" type="date" min={today} defaultValue={v.desired_date} className="input" aria-invalid={!!f.desired_date} aria-describedby={describedBy("desired_date")} />
          <Err id={`${uid}desired_date`} msg={f.desired_date} />
        </div>
        <div className="sm:col-span-2">
          <p id={`${uid}photos-label`} className="label">Fotos de referencia <span className="font-normal text-muted">(opcional)</span></p>
          <PhotoPicker photos={photos} onChange={setPhotos} error={f.photos} describedBy={describedBy("photos", true)} />
          <p id={`${uid}photos-hint`} className="hint">Hasta {MAX_PHOTOS} fotos: un dibujo, una foto parecida o lo que tengas. Las reducimos automáticamente. Solo DIVEKA las verá.</p>
          <Err id={`${uid}photos`} msg={f.photos} />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="sello mb-4 text-xs">Tu aceptación</legend>
        {Object.entries(ACEPTAR).map(([k, { doc }]) => (
          <div key={k}>
            <label className="flex min-h-11 items-start gap-3 text-sm text-cream">
              <input type="checkbox" name={k} required className="mt-0.5 h-6 w-6 shrink-0 accent-gold" defaultChecked={v[k] === "on"} aria-invalid={!!f[k]} aria-describedby={f[k] ? `${uid}${k}-error` : undefined} />
              <span>
                {CASILLAS[doc].map((p) => (typeof p === "string" ? p : <Link key={p.href} href={p.href} className="text-gold-soft underline underline-offset-2" target="_blank">{p.texto}</Link>))}{" "}
                <span className="text-gold">*</span>
              </span>
            </label>
            <Err id={`${uid}${k}`} msg={f[k]} />
          </div>
        ))}
        <p className="hint">Guardamos la fecha y la forma en que aceptas. Si tienes menos de 15 años, pide a tu representante legal que envíe la solicitud.</p>
      </fieldset>

      <button type="submit" className="btn-gold w-full px-4 py-3.5 text-base whitespace-normal sm:w-auto sm:px-8" disabled={pending || preparing}>
        {(pending || preparing) && <span className="giro" aria-hidden />}
        {preparing ? "Preparando fotos…" : pending ? "Enviando…" : "Enviar solicitud de cotización"}
      </button>
    </form>
  );
}
