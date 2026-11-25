"use client";
import { useActionState } from "react";
import { saveWork } from "@/app/admin/(panel)/trabajos/actions";
import type { Category, Product, Work } from "@/lib/domain/types";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

export function WorkForm({ work, categories, products }: { work?: Work; categories: Category[]; products: Pick<Product, "id" | "name" | "status">[] }) {
  const [state, action] = useActionState<ActionState, FormData>(saveWork, {});
  const w = work;
  return (
    <form action={action} className="card space-y-5 p-5" noValidate>
      {w && <input type="hidden" name="id" value={w.id} />}
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="label">Título del trabajo <span className="text-gold">*</span></label>
          <input id="title" name="title" required defaultValue={w?.title} className="input" />
          <FieldError state={state} name="title" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Descripción</label>
          <textarea id="description" name="description" rows={4} defaultValue={w?.description ?? ""} className="input" placeholder="Qué se hizo y para qué. Solo información verdadera." />
          <FieldError state={state} name="description" />
        </div>
        <div>
          <label htmlFor="category_id" className="label">Categoría</label>
          <select id="category_id" name="category_id" defaultValue={w?.category_id ?? ""} className="input">
            <option value="">Sin categoría</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="linked_product_id" className="label">¿Se vende como producto?</label>
          <select id="linked_product_id" name="linked_product_id" defaultValue={w?.linked_product_id ?? ""} className="input">
            <option value="">No — es solo un ejemplo de portafolio</option>
            {products.map((p) => <option key={p.id} value={p.id}>Sí: {p.name}{p.status !== "publicado" ? " (no publicado)" : ""}</option>)}
          </select>
          <p className="hint">Tú decides si este trabajo se vincula a un producto del catálogo.</p>
        </div>
        <div>
          <label htmlFor="status" className="label">Estado</label>
          <select id="status" name="status" defaultValue={w?.status ?? "publicado"} className="input">
            <option value="publicado">Publicado</option>
            <option value="oculto">Oculto</option>
          </select>
        </div>
        <div>
          <label htmlFor="completed_on" className="label">Fecha de realización</label>
          <input id="completed_on" name="completed_on" type="date" defaultValue={w?.completed_on ?? ""} className="input" />
        </div>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="is_featured" defaultChecked={w?.is_featured} className="h-5 w-5 accent-[#d4af37]" />
          Destacar en la página de inicio
        </label>
      </div>
      <SubmitButton>{w ? "Guardar cambios" : "Crear trabajo"}</SubmitButton>
    </form>
  );
}
