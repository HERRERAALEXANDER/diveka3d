/**
 * Reduce una foto EN EL NAVEGADOR antes de enviarla (máx. 2000 px, JPEG). Así una foto de celular
 * de 6 MB baja a ~400 KB: carga rápido con datos móviles y cabe en los límites del hosting gratuito.
 * El servidor vuelve a revisar y procesar la imagen de todos modos.
 */
export async function compressImage(file: File, maxSide = 2000, quality = 0.85): Promise<File> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const type = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
    if (!blob || (blob.size >= file.size && ["image/jpeg", "image/png", "image/webp"].includes(file.type))) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + (type === "image/png" ? ".png" : ".jpg");
    return new File([blob], name, { type });
  } catch {
    return file; // si el navegador no puede leerla, el servidor dará un mensaje claro
  }
}

export async function compressFormImages(fd: FormData, field: string, maxSide?: number) {
  const files = fd.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
  fd.delete(field);
  for (const f of files) fd.append(field, await compressImage(f, maxSide));
}
