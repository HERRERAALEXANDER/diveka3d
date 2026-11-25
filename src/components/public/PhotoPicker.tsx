"use client";
import { useEffect, useRef, useState } from "react";
import { compressImage } from "@/lib/client/compress";

export const MAX_PHOTOS = 5;
const MAX_MB = 15;

export interface PickedPhoto {
  id: string;
  file: File;
  url: string;
}

/**
 * Selector de fotos de referencia:
 * - Botones grandes "Tomar foto" (cámara del celular) y "Elegir fotos" (galería), y arrastrar y soltar en computadora.
 * - Vista previa con opción de quitar cada foto; contador de fotos.
 * - Reduce cada foto en el navegador (y convierte fotos de iPhone HEIC a JPG cuando el navegador puede).
 * - Las fotos se guardan en el estado: si el formulario muestra un error, NO se pierden.
 */
export function PhotoPicker({ photos, onChange, error, describedBy }: { photos: PickedPhoto[]; onChange: (p: PickedPhoto[]) => void; error?: string; describedBy?: string }) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const latest = useRef(photos);
  useEffect(() => {
    latest.current = photos;
  }, [photos]);

  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  async function add(list: FileList | File[] | null) {
    if (!list) return;
    const files = Array.from(list);
    if (!files.length) return;
    setNote(null);
    setBusy(true);
    const problems: string[] = [];
    const out: PickedPhoto[] = [];
    const room = MAX_PHOTOS - latest.current.length;
    if (files.length > room) problems.push(room > 0 ? `Solo caben ${room} foto(s) más (máximo ${MAX_PHOTOS}).` : `Ya tienes ${MAX_PHOTOS} fotos, el máximo.`);
    for (const f of files.slice(0, Math.max(0, room))) {
      const heic = /hei[cf]$/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
      if (!f.type.startsWith("image/") && !heic) {
        problems.push(`"${f.name}" no es una foto.`);
        continue;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        problems.push(`"${f.name}" pesa más de ${MAX_MB} MB.`);
        continue;
      }
      const small = await compressImage(f, 1600, 0.8).catch((e) => {
        console.error("[fotos]", e);
        return null;
      });
      if (!small) {
        problems.push(`No pudimos leer "${f.name}". Prueba con otra foto o envíala por WhatsApp.`);
        continue;
      }
      if (!/^image\/(jpeg|png|webp)$/.test(small.type)) {
        problems.push(`"${f.name}" está en un formato que este navegador no puede leer. En el iPhone: Ajustes → Cámara → Formatos → "Más compatible", o envíala por WhatsApp.`);
        continue;
      }
      out.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file: small, url: URL.createObjectURL(small) });
    }
    onChange([...latest.current, ...out]);
    setNote(problems.length ? problems.join(" ") : null);
    setBusy(false);
  }

  function remove(id: string) {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.url);
    onChange(photos.filter((x) => x.id !== id));
    setNote(null);
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void add(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-4 transition-colors sm:p-5 ${drag ? "border-gold bg-gold/10" : error ? "border-danger/60" : "border-line bg-surface-2/50"}`}
        aria-describedby={describedBy}
      >
        {photos.length > 0 && (
          <ul className="mb-4 grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label="Fotos elegidas">
            {photos.map((p, i) => (
              <li key={p.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={`Foto de referencia ${i + 1}`} width={160} height={160} className="aspect-square w-full rounded-xl border border-line object-cover" />
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-ink text-cream shadow transition-colors hover:border-danger hover:text-danger"
                  aria-label={`Quitar foto ${i + 1}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" className="btn-outline" disabled={full || busy} onClick={() => galleryRef.current?.click()}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <path d="m21 16-5-5-8 8" />
            </svg>
            {busy ? "Preparando fotos…" : photos.length ? "Agregar más fotos" : "Elegir fotos"}
          </button>
          <button type="button" className="btn-outline sm:hidden" disabled={full || busy} onClick={() => cameraRef.current?.click()}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            Tomar foto
          </button>
          <p className="text-sm text-muted">
            <span className="tabular font-semibold text-cream">{photos.length} de {MAX_PHOTOS}</span>
            <span className="hidden sm:inline"> · o arrastra las fotos aquí</span>
          </p>
        </div>
        <input ref={galleryRef} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      </div>
      {note && <p className="field-error" role="alert">{note}</p>}
    </div>
  );
}
