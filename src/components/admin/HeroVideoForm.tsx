"use client";
import { useState, useTransition } from "react";
import { confirmHeroVideo, prepareHeroVideo, removeHeroVideoAction, uploadHeroVideoLocal } from "@/app/admin/(panel)/configuracion/actions";

/**
 * Video corto de portada: el trabajo REAL de DIVEKA (por ejemplo, la impresora haciendo una pieza).
 * En modo Supabase el video va directo del navegador al almacenamiento (con barra de progreso),
 * así no choca con el límite de 4,5 MB del servidor al publicar.
 */
export function HeroVideoForm({ videoUrl }: { videoUrl: string | null }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const shown = preview ?? videoUrl;

  function pick(f: File | undefined) {
    setMsg(null);
    setFile(f ?? null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
    if (f && !/^video\/(mp4|webm)$/.test(f.type)) setMsg({ text: "Ese archivo no es MP4 ni WebM. Elige el video tal como sale del celular." });
    else if (f && f.size > 20 * 1024 * 1024) setMsg({ text: `El video pesa ${(f.size / 1024 / 1024).toFixed(1)} MB; el máximo es 20 MB. Usa uno más corto (10 a 20 segundos).` });
  }

  function putWithProgress(url: string, f: File) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", f.type);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
      xhr.onerror = () => reject(new Error("red"));
      xhr.send(f);
    });
  }

  function upload() {
    if (!file) return;
    start(async () => {
      setMsg(null);
      const prep = await prepareHeroVideo(file.type, file.size);
      if (prep.message || !prep.key) return setMsg({ text: prep.message ?? "No se pudo preparar la subida." });
      if (prep.url) {
        try {
          setProgress(0);
          await putWithProgress(prep.url, file);
        } catch {
          setProgress(null);
          return setMsg({ text: "No se pudo subir el video. Revisa tu conexión e inténtalo de nuevo. Si dice permiso, falta el paso de la base de datos." });
        }
        const r = await confirmHeroVideo(prep.key);
        setProgress(null);
        setMsg({ ok: r.ok, text: r.message ?? "" });
      } else {
        const fd = new FormData();
        fd.set("video", file);
        const r = await uploadHeroVideoLocal({}, fd);
        setMsg({ ok: r.ok, text: r.message ?? "" });
      }
      setFile(null);
    });
  }

  const invalid = !!file && (!/^video\/(mp4|webm)$/.test(file.type) || file.size > 20 * 1024 * 1024);

  return (
    <section className="card space-y-4 p-5" aria-labelledby="t-video">
      <h2 id="t-video" className="font-display text-2xl">Video de portada</h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex aspect-video w-full max-w-xs shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gold/50 bg-surface-2">
          {shown ? (
            <video key={shown} src={shown} muted loop playsInline autoPlay controls className="h-full w-full object-cover" aria-label="Vista previa del video de portada" />
          ) : (
            <span className="text-sm text-muted">Sin video (se muestra la foto)</span>
          )}
        </div>
        <div className="space-y-3 text-sm">
          <p className="text-cream/85">
            Graba con el celular <strong>10 a 20 segundos del trabajo real</strong>: la impresora haciendo una pieza, el acabado o la pieza terminada en la mano.
            Se reproduce en silencio y en bucle en la página de inicio. MP4 o WebM, hasta 20 MB.
          </p>
          <label className="btn-outline cursor-pointer">
            1. Elegir video
            <input type="file" accept="video/mp4,video/webm" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {file && <p className="text-muted">Elegido: {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-gold" disabled={!file || invalid || pending} onClick={upload}>
              {pending ? (progress !== null ? `Subiendo… ${progress}%` : "Guardando…") : "2. Subir video"}
            </button>
            {videoUrl && !file && (
              <button
                type="button"
                className="btn-danger btn-sm"
                disabled={pending}
                onClick={() => {
                  if (!confirm("¿Quitar el video de la portada?")) return;
                  start(async () => {
                    const r = await removeHeroVideoAction();
                    setPreview(null);
                    setMsg({ ok: r.ok, text: r.message ?? "" });
                  });
                }}
              >
                Quitar video
              </button>
            )}
          </div>
          {progress !== null && (
            <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso de subida">
              <div className="h-full bg-gold transition-[width]" style={{ width: `${progress}%` }} />
            </div>
          )}
          <p aria-live="polite" className={msg?.ok ? "text-ok" : "field-error"}>{msg?.text}</p>
        </div>
      </div>
    </section>
  );
}
