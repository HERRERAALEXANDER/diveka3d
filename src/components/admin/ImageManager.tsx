"use client";
import { startTransition, useActionState, useState } from "react";
import { deleteImage, setCoverImage, uploadImages } from "@/app/admin/(panel)/fotos/actions";
import { compressFormImages } from "@/lib/client/compress";
import { FormMessage, SubmitButton, type ActionState } from "./ui";

type Img = { id: string; url_sm: string; url_lg: string; alt: string | null; use_in_marketing: boolean; width: number; height: number };

export function ImageManager({ ownerType, ownerId, images }: { ownerType: "product" | "work"; ownerId: string; images: Img[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(uploadImages, {});
  const [preparing, setPreparing] = useState(false);
  return (
    <section className="card space-y-5 p-5" aria-labelledby="t-fotos">
      <div>
        <h2 id="t-fotos" className="font-semibold">Fotografías</h2>
        <p className="hint">Usa fotos REALES de tus trabajos. Se reducen automáticamente para ahorrar espacio. La primera es la principal.</p>
      </div>

      {images.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-xl border border-line bg-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width={640} height={640} loading="lazy" src={img.url_sm} alt={img.alt ?? ""} className="aspect-square w-full object-cover" />
              <div className="space-y-1.5 p-2 text-xs">
                {i === 0 ? (
                  <p className="font-semibold text-gold">★ Foto principal</p>
                ) : (
                  <form action={setCoverImage}>
                    <input type="hidden" name="media_id" value={img.id} />
                    <button className="text-gold-soft underline">Hacer principal</button>
                  </form>
                )}
                <form action={deleteImage}>
                  <input type="hidden" name="media_id" value={img.id} />
                  <SubmitButton className="text-danger underline" pendingText="Quitando…" confirm="¿Quitar esta foto?">Quitar</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-gold/40 p-6 text-center text-sm text-muted">Todavía no hay fotos. Sube al menos una para que se vea bien en la web.</p>
      )}

      <form
        className="space-y-3"
        action={async (fd) => {
          setPreparing(true);
          try {
            await compressFormImages(fd, "photos", 2400);
          } finally {
            setPreparing(false);
          }
          startTransition(() => action(fd));
        }}
      >
        <input type="hidden" name="owner_type" value={ownerType} />
        <input type="hidden" name="owner_id" value={ownerId} />
        <div>
          <label htmlFor="photos" className="label">Agregar fotos</label>
          <input id="photos" name="photos" type="file" accept="image/*" multiple className="input file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-3 file:py-1 file:text-sm file:font-semibold file:text-ink" />
          <p className="hint">Hasta 10 a la vez. JPG, PNG o WebP (las de iPhone se convierten solas al subirlas desde el navegador).</p>
        </div>
        <div>
          <label htmlFor="alt" className="label">Descripción breve de la foto (opcional)</label>
          <input id="alt" name="alt" maxLength={160} className="input" placeholder="Ej.: llavero dragón en color dorado" />
          <p className="hint">Ayuda a personas con discapacidad visual y a Google.</p>
        </div>
        <FormMessage state={state} />
        <button className="btn-outline" disabled={pending || preparing}>{preparing ? "Preparando fotos…" : pending ? "Subiendo…" : "Subir fotos"}</button>
      </form>
    </section>
  );
}
