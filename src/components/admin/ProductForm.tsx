"use client";
import { useActionState } from "react";
import { saveProduct } from "@/app/admin/(panel)/productos/actions";
import { AVAILABILITY_LABEL, PRODUCT_STATUS_LABEL } from "@/lib/domain/labels";
import { AVAILABILITY, PRODUCT_STATUSES, type Category, type Product } from "@/lib/domain/types";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action] = useActionState<ActionState, FormData>(saveProduct, {});
  const p = product;
  return (
    <form action={action} className="card space-y-5 p-5" noValidate>
      {p && <input type="hidden" name="id" value={p.id} />}
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="name" className="label">Nombre del producto <span className="text-gold">*</span></label>
          <input id="name" name="name" required defaultValue={p?.name} className="input" />
          <FieldError state={state} name="name" />
        </div>
        <div>
          <label htmlFor="category_id" className="label">Categoría</label>
          <select id="category_id" name="category_id" defaultValue={p?.category_id ?? ""} className="input">
            <option value="">Sin categoría</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <p className="hint">Las categorías se crean en Configuración.</p>
        </div>
        <div>
          <label htmlFor="status" className="label">Estado de publicación <span className="text-gold">*</span></label>
          <select id="status" name="status" defaultValue={p?.status ?? "borrador"} className="input">
            {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{PRODUCT_STATUS_LABEL[s]}</option>)}
          </select>
          <p className="hint">Solo los productos “Publicado” se ven en la web.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="short_description" className="label">Descripción corta</label>
          <input id="short_description" name="short_description" maxLength={200} defaultValue={p?.short_description ?? ""} className="input" placeholder="Una frase que se ve en la tarjeta del catálogo" />
          <FieldError state={state} name="short_description" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Descripción completa</label>
          <textarea id="description" name="description" rows={5} defaultValue={p?.description ?? ""} className="input" />
          <p className="hint">Escribe solo información verdadera. No inventes materiales ni medidas.</p>
          <FieldError state={state} name="description" />
        </div>
        <div>
          <label htmlFor="features" className="label">Características verificadas</label>
          <textarea id="features" name="features" rows={4} defaultValue={p?.features.join("\n")} className="input" placeholder={"Una por línea, por ejemplo:\nArticulado\nMide 12 cm de largo"} />
          <FieldError state={state} name="features" />
        </div>
        <div>
          <label htmlFor="customization_options" className="label">Opciones de personalización</label>
          <textarea id="customization_options" name="customization_options" rows={4} defaultValue={p?.customization_options.join("\n")} className="input" placeholder={"Una por línea, por ejemplo:\nColor a elección\nNombre grabado"} />
          <FieldError state={state} name="customization_options" />
        </div>
        <div>
          <label htmlFor="price" className="label">Precio (USD)</label>
          <input id="price" name="price" inputMode="decimal" defaultValue={p?.price ?? ""} className="input" placeholder="Vacío = “Precio a cotizar”" />
          <p className="hint">Opcional. Si lo dejas vacío, la web dice “Precio a cotizar”.</p>
          <FieldError state={state} name="price" />
        </div>
        <div>
          <label htmlFor="price_note" className="label">Nota del precio</label>
          <input id="price_note" name="price_note" maxLength={120} defaultValue={p?.price_note ?? ""} className="input" placeholder="Ej.: por unidad" />
        </div>
        <div>
          <label htmlFor="availability" className="label">Disponibilidad <span className="text-gold">*</span></label>
          <select id="availability" name="availability" defaultValue={p?.availability ?? "bajo_pedido"} className="input">
            {AVAILABILITY.map((a) => <option key={a} value={a}>{AVAILABILITY_LABEL[a]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="availability_note" className="label">Nota de disponibilidad</label>
          <input id="availability_note" name="availability_note" maxLength={160} defaultValue={p?.availability_note ?? ""} className="input" placeholder="Solo si es verdad, ej.: 3 unidades listas" />
        </div>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="is_featured" defaultChecked={p?.is_featured} className="h-5 w-5 accent-[#d4af37]" />
          Destacar en la página de inicio
        </label>
      </div>
      <SubmitButton>{p ? "Guardar cambios" : "Crear producto"}</SubmitButton>
    </form>
  );
}
