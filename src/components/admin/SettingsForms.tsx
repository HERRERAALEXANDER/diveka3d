"use client";
import { useActionState, useState } from "react";
import {
  deleteCategoryAction,
  samplesAction,
  saveCategoryAction,
  saveSettings,
  uploadLogo,
} from "@/app/admin/(panel)/configuracion/actions";
import type { BusinessSettings, Category } from "@/lib/domain/types";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

export function SettingsForm({ s }: { s: BusinessSettings }) {
  const [state, action] = useActionState<ActionState, FormData>(saveSettings, {});
  const field = (name: keyof BusinessSettings, label: string, hint?: string, placeholder?: string) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} defaultValue={(s[name] as string) ?? ""} placeholder={placeholder} className="input" />
      {hint && <p className="hint">{hint}</p>}
      <FieldError state={state} name={name} />
    </div>
  );
  return (
    <form action={action} className="card space-y-4 p-5" noValidate>
      <h2 className="font-semibold">Datos del negocio</h2>
      <p className="hint">Nombre y eslogan son fijos: “{s.business_name}” · “{s.slogan}”.</p>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        {field("whatsapp_number", "WhatsApp", "Se muestra en toda la web.", "0993459564")}
        {field("instagram_url", "Instagram (enlace)", undefined, "https://www.instagram.com/diveka3d/")}
        {field("tiktok_url", "TikTok (enlace)", "Déjalo vacío hasta confirmar el enlace exacto. Vacío = no se muestra.", "https://www.tiktok.com/@diveka3d")}
        {field("facebook_url", "Facebook (enlace)", "Opcional.")}
        {field("contact_email", "Correo de contacto", "Opcional.")}
        {field("city", "Ciudad", "Solo si quieres mostrarla.")}
      </div>
      <div>
        <label htmlFor="about" className="label">Presentación breve (pie de página)</label>
        <textarea id="about" name="about" rows={3} defaultValue={s.about ?? ""} className="input" />
      </div>
      <div>
        <label htmlFor="response_note" className="label">Nota sobre la respuesta a cotizaciones</label>
        <input id="response_note" name="response_note" defaultValue={s.response_note ?? ""} className="input" placeholder="Ej.: Respondemos de lunes a sábado." />
        <p className="hint">No prometas tiempos que no puedas cumplir.</p>
      </div>
      <fieldset className="space-y-2 rounded-xl border border-line p-4">
        <legend className="px-1 text-sm font-semibold">Envíos (se muestran en la web cuando los confirmas)</legend>
        <label htmlFor="shipping_note" className="label">Texto de cobertura de envíos</label>
        <input id="shipping_note" name="shipping_note" defaultValue={s.shipping_note ?? "Realizamos envíos a Quito y a todo el Ecuador"} maxLength={140} className="input" />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="shipping_confirmed" defaultChecked={!!s.shipping_confirmed} className="mt-0.5 h-5 w-5 shrink-0 accent-[#c9a646]" />
          <span>Confirmo que esta cobertura de envíos es correcta y está vigente. <span className="text-muted">(Si no la marcas, el texto NO aparece en las publicidades.)</span></span>
        </label>
        <FieldError state={state} name="shipping_note" />
      </fieldset>
      <SubmitButton>Guardar configuración</SubmitButton>
    </form>
  );
}

export function LogoForm({ logoUrl }: { logoUrl: string | null }) {
  const [state, action] = useActionState<ActionState, FormData>(uploadLogo, {});
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const shown = preview ?? logoUrl;
  return (
    <form action={action} className="card space-y-4 border-gold/40 p-5" id="logo">
      <h2 className="font-display text-2xl">Logo oficial</h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl border border-dashed border-gold/60 bg-[#1f1e1b] p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown ? <img src={shown} alt="Vista previa del logo" className="max-h-full max-w-full object-contain" /> : <span className="text-sm text-muted">Sin logo</span>}
        </div>
        <div className="space-y-3">
          <p className="text-sm text-cream/85">
            Sube el archivo ORIGINAL de tu logo. Ideal: <strong>PNG con fondo transparente</strong> (también JPG o WebP, hasta 3 MB). Se guarda sin ningún cambio.
          </p>
          <label className="btn-gold cursor-pointer">
            1. Elegir archivo del logo
            <input
              name="logo"
              type="file"
              accept="image/png,image/jpeg,image/webp,.svg"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setWarn(null);
                if (!f) return;
                setName(`${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`);
                if (!/^image\/(png|jpeg|webp)$/.test(f.type)) {
                  setWarn("Este archivo no es PNG, JPG ni WebP. Si tu logo es de Inkscape (.svg), expórtalo como PNG: Archivo → Exportar → PNG.");
                } else if (f.size > 3 * 1024 * 1024) {
                  setWarn("El archivo pesa más de 3 MB. Expórtalo de nuevo como PNG de unos 1000 píxeles de ancho.");
                }
                setPreview(URL.createObjectURL(f));
              }}
            />
          </label>
          {name && <p className="text-sm">Elegiste: <strong className="text-gold-soft">{name}</strong></p>}
          {warn && <p className="field-error" role="alert">{warn}</p>}
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-outline" pendingText="Subiendo…">2. Subir logo</SubmitButton>
    </form>
  );
}

function CategoryRow({ c }: { c?: Category }) {
  const [state, action] = useActionState<ActionState, FormData>(saveCategoryAction, {});
  return (
    <li className="space-y-2 border-b border-line py-3 last:border-0">
      <form action={action} className="grid items-end gap-2 sm:grid-cols-[1fr_90px_auto_auto]">
        {c && <input type="hidden" name="id" value={c.id} />}
        <div>
          <label className="sr-only" htmlFor={`cat-${c?.id ?? "new"}`}>Nombre</label>
          <input id={`cat-${c?.id ?? "new"}`} name="name" defaultValue={c?.name} placeholder="Nueva categoría" className="input" />
        </div>
        <div>
          <label className="sr-only" htmlFor={`sort-${c?.id ?? "new"}`}>Orden</label>
          <input id={`sort-${c?.id ?? "new"}`} name="sort" type="number" min={0} defaultValue={c?.sort ?? 0} className="input" title="Orden" />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="is_active" defaultChecked={c ? c.is_active : true} className="h-4 w-4 accent-[#d4af37]" /> Visible
        </label>
        <SubmitButton className="btn-outline btn-sm">{c ? "Guardar" : "Agregar"}</SubmitButton>
      </form>
      <FormMessage state={state} />
      {c && (
        <form action={deleteCategoryAction}>
          <input type="hidden" name="id" value={c.id} />
          <SubmitButton className="text-xs text-danger underline" pendingText="Borrando…" confirm={`¿Borrar la categoría "${c.name}"? Sus productos quedarán sin categoría.`}>Borrar</SubmitButton>
        </form>
      )}
    </li>
  );
}

export function CategoriesForm({ categories }: { categories: Category[] }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold">Categorías</h2>
      <p className="hint">Organizan el catálogo y los trabajos.</p>
      <ul className="mt-2">
        {categories.map((c) => <CategoryRow key={c.id} c={c} />)}
        <CategoryRow />
      </ul>
    </section>
  );
}

export function SamplesForm({ count }: { count: number }) {
  const [state, action] = useActionState<ActionState, FormData>(samplesAction, {});
  return (
    <form action={action} id="ejemplos" className="card space-y-3 border-gold/40 p-5">
      <h2 className="font-semibold">Datos de ejemplo</h2>
      <p className="text-sm text-muted">
        Sirven para ver la web funcionando antes de cargar tu información real. Están marcados como [EJEMPLO], no tienen fotos ni precios.
        {count > 0 ? ` Ahora hay ${count} cargados.` : ""}
      </p>
      <FormMessage state={state} />
      {count > 0 ? (
        <>
          <input type="hidden" name="op" value="remove" />
          <SubmitButton className="btn-danger btn-sm" pendingText="Borrando…" confirm="¿Borrar todos los datos de ejemplo?">Borrar datos de ejemplo</SubmitButton>
        </>
      ) : (
        <>
          <input type="hidden" name="op" value="load" />
          <SubmitButton className="btn-outline btn-sm" pendingText="Cargando…">Cargar datos de ejemplo</SubmitButton>
        </>
      )}
    </form>
  );
}
